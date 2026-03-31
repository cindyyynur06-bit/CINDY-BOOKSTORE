const pool = require('../database/connection');

const createProduct = async (req, res) => {
  try {
    const { name_product, price, image, description } = req.body;
    
    // Validasi Input Dasar
    if (!name_product || !price) {
      return res.status(400).json({
        success: false,
        message: 'Nama produk dan harga wajib diisi!'
      });
    }

    // --- LOGIKA ANTI-DUPLIKAT ---
    // Mencari apakah nama sudah ada (Case Insensitive / tidak peduli huruf besar kecil)
    const checkDuplicate = await pool.query(
      'SELECT name_product FROM products WHERE LOWER(name_product) = LOWER($1)',
      [name_product]
    );

    if (checkDuplicate.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Gagal: Produk '${name_product}' sudah ada di katalog!`
      });
    }
    
    // --- QUERY INSERT ---
    // Menambahkan id_category secara default (misal: 1) agar tidak error 'not-null constraint'
    const query = `
      INSERT INTO products (name_product, price, image, description, id_category) 
      VALUES ($1, $2, $3, $4, $5) 
      RETURNING *
    `;
    
    const result = await pool.query(query, [
      name_product,
      price,
      image || null, // Menggunakan image sesuai field di Dashboard.jsx Anda
      description || null,
      1 // Nilai default kategori agar database tidak menolak (Error Not-Null)
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan!',
      data: result.rows[0]
    });
    
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error: ' + error.message 
    });
  }
};

// 2. GET ALL PRODUCTS
const getAllProducts = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id_product DESC');
    // Kirim data langsung atau dalam objek success (sesuaikan dengan frontend Anda)
    res.status(200).json(result.rows); 
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 3. GET PRODUCT BY ID
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM products WHERE id_product = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 4. UPDATE PRODUCT
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name_product, price, image, description } = req.body;

    // Cek duplikat nama saat update (kecuali untuk produk itu sendiri)
    const checkName = await pool.query(
      'SELECT id_product FROM products WHERE LOWER(name_product) = LOWER($1) AND id_product != $2',
      [name_product, id]
    );

    if (checkName.rows.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Gagal: Nama produk sudah digunakan oleh buku lain!' 
      });
    }

    const query = `
      UPDATE products 
      SET name_product = $1, price = $2, image = $3, description = $4 
      WHERE id_product = $5 RETURNING *
    `;
    const result = await pool.query(query, [name_product, price, image, description, id]);
    
    res.status(200).json({ 
      success: true, 
      message: 'Produk berhasil diperbarui!', 
      data: result.rows[0] 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 5. DELETE PRODUCT
const deleteProduct = async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id_product = $1', [req.params.id]);
    res.status(200).json({ success: true, message: 'Produk berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { 
  getAllProducts, 
  getProductById, 
  createProduct, 
  updateProduct, 
  deleteProduct 
};