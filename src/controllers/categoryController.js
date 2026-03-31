// ✅ GET ALL CATEGORIES
app.get('/api/categories', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id_category, name_category, description, created_at, updated_at
      FROM categories ORDER BY name_category ASC
    `);
    
    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      data: result.rows // Frontend akan membaca res.data.data
    });
    
  } catch (error) {
    console.error('❌ GET ALL CATEGORIES ERROR:', error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Database error: ' + error.message 
    });
  }
});

// ✅ GET CATEGORY BY ID
app.get('/api/categories/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM categories WHERE id_category = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database error' });
  }
});

// ✅ STORE NEW CATEGORY (Admin Only)
app.post('/api/categories', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { name_category, description } = req.body;
    
    if (!name_category) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }
    
    const result = await pool.query(
      `INSERT INTO categories (name_category, description) 
       VALUES ($1, $2) RETURNING *`,
      [name_category, description || null]
    );
    
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: result.rows[0]
    });
    
  } catch (error) {
    if (error.message.includes('unique constraint') || error.message.includes('duplicate key')) {
      return res.status(400).json({ success: false, message: 'Category name already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

// ✅ MODIFY CATEGORY (Admin Only)
app.put('/api/categories/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { name_category, description } = req.body;
    
    const result = await pool.query(
      `UPDATE categories 
       SET name_category = $1, description = $2, updated_at = NOW()
       WHERE id_category = $3 RETURNING *`,
      [name_category, description || null, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    
    res.json({
      success: true,
      message: 'Category updated successfully',
      data: result.rows[0]
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ✅ DELETE CATEGORY (Admin Only)
app.delete('/api/categories/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Proteksi: Cek apakah kategori masih dipakai oleh produk
    const productsCheck = await pool.query(
      'SELECT id_product FROM products WHERE id_category = $1 LIMIT 1',
      [id]
    );
    
    if (productsCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Gagal hapus! Kategori ini masih digunakan oleh beberapa produk.'
      });
    }
    
    const result = await pool.query('DELETE FROM categories WHERE id_category = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    
    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});