const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const pool = require("./db"); 
const bcrypt = require("bcrypt");
require("dotenv").config();

const app = express();
const SECRET_KEY = process.env.JWT_SECRET || 'UKT_CINDY_SECRET';

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Silakan Login" });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ message: "Sesi Habis" });
        req.user = user;
        next();
    });
};

// --- AUTH LOGIN ---
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE username=$1', [username]);
        if (result.rows.length === 0) return res.status(401).json({ success: false, message: 'User tidak ditemukan' });
        const user = result.rows[0];
        if (!user.is_active) return res.status(403).json({ success: false, message: 'Akun dinonaktifkan!' });
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(401).json({ success: false, message: 'Password Salah' });
        const token = jwt.sign({ id_user: user.id_user, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '1d' });
        res.json({ success: true, token, user: { username: user.username, role: user.role } });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// --- API USERS (Melihat Daftar User perlu Token) ---
app.get('/api/users', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query('SELECT id_user, username, email, role, is_active FROM users ORDER BY id_user ASC');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

// --- REGISTER USER (TIDAK PERLU authenticateToken) ---
app.post('/api/users', async (req, res) => {
    const { username, password, role, email } = req.body;
    try {
        // Cek duplikat username
        const checkUser = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        if (checkUser.rows.length > 0) {
            return res.status(400).json({ message: "Gagal: Username sudah digunakan!" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await pool.query(
            'INSERT INTO users (username, password, role, is_active, email) VALUES ($1, $2, $3, $4, $5)', 
            [username, hashedPassword, role || 'Cashier', true, email]
        );
        res.json({ success: true, message: "User Berhasil Terdaftar!" });
    } catch (err) { res.status(500).json({ message: "Gagal: " + err.message }); }
});

app.put('/api/users/toggle/:id', authenticateToken, async (req, res) => {
    const { is_active } = req.body;
    const { id } = req.params;
    try {
        await pool.query('UPDATE users SET is_active = $1 WHERE id_user = $2', [is_active, id]);
        res.json({ message: "Status User Berhasil Diperbarui!" });
    } catch (err) { res.status(500).json({ message: "Gagal Update: " + err.message }); }
});

// --- CRUD PRODUK (Lengkap dengan Anti-Duplikat & Fix Null) ---
app.get('/api/products', async (req, res) => {
    try {
        const result = await pool.query('SELECT p.*, c.name_category FROM products p LEFT JOIN categories c ON p.id_category = c.id_category ORDER BY p.id_product DESC');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ message: err.message }); }
});

app.post('/api/products', authenticateToken, async (req, res) => {
    const { name_product, price, image, description, id_category } = req.body;
    try {
        const checkDuplicate = await pool.query('SELECT * FROM products WHERE LOWER(name_product) = LOWER($1)', [name_product]);
        if (checkDuplicate.rows.length > 0) {
            return res.status(400).json({ message: `Gagal: Produk '${name_product}' sudah ada!` });
        }
        const fixedPrice = parseFloat(price) || 0;
        const fixedCategory = id_category || 1;
        const result = await pool.query(
            'INSERT INTO products (name_product, price, image, description, id_category) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [name_product, fixedPrice, image, description, fixedCategory]
        );
        res.json({ success: true, message: "Berhasil tambah produk", data: result.rows[0] });
    } catch (err) { res.status(500).json({ message: "Gagal: " + err.message }); }
});

app.put('/api/products/:id', authenticateToken, async (req, res) => {
    const { name_product, price, image, description, id_category } = req.body;
    try {
        const fixedPrice = parseFloat(price) || 0;
        const fixedCategory = id_category || 1;
        await pool.query(
            'UPDATE products SET name_product=$1, price=$2, image=$3, description=$4, id_category=$5 WHERE id_product=$6',
            [name_product, fixedPrice, image, description, fixedCategory, req.params.id]
        );
        res.json({ message: "Produk Berhasil Diupdate!" });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

app.delete('/api/products/:id', authenticateToken, async (req, res) => {
    try {
        await pool.query('DELETE FROM products WHERE id_product = $1', [req.params.id]);
        res.json({ message: "Produk Berhasil Dihapus!" });
    } catch (err) { res.status(500).json({ message: err.message }); }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));