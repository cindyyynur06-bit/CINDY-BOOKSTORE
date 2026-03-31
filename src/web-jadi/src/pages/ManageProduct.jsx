import { useEffect, useState } from "react";
import axios from "axios";

function ManageProduct() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ name_product: "", price: "", stock: "", image: "", description: "" });
  const [editId, setEditId] = useState(null);

  useEffect(() => { fetchProducts(); }, []);

  const fetchProducts = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/products");
      // PERBAIKAN: Gunakan setProducts (pakai s) agar sesuai dengan useState di atas
      setProducts(res.data);
    } catch (err) {
      console.error("Gagal ambil data:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`http://localhost:5000/api/products/${editId}`, form);
      } else {
        await axios.post("http://localhost:5000/api/products", form);
      }
      setForm({ name_product: "", price: "", stock: "", image: "", description: "" });
      setEditId(null);
      fetchProducts();
      alert("Berhasil disimpan!");
    } catch (err) { alert("Gagal simpan"); }
  };

  return (
    <div style={{ padding: "20px", color: "white" }}>
      <h2>📦 Kelola Produk</h2>
      <form onSubmit={handleSubmit} style={{ marginBottom: "20px" }}>
        <input placeholder="Judul" value={form.name_product} onChange={e => setForm({...form, name_product: e.target.value})} required />
        <input placeholder="Harga" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} required />
        <button type="submit">{editId ? "Update" : "Tambah"}</button>
      </form>

      <table border="1" width="100%" style={{ borderColor: "#444" }}>
        <thead>
          <tr><th>Judul</th><th>Harga</th><th>Aksi</th></tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p.id_product}>
              <td>{p.name_product}</td>
              <td>Rp {Number(p.price).toLocaleString()}</td>
              <td>
                <button onClick={() => { setEditId(p.id_product); setForm(p); }}>Edit</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ManageProduct;