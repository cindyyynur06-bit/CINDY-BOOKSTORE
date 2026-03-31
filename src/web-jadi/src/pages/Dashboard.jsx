import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import ProductCard from "../components/ProductCard";

function Dashboard() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [cart, setCart] = useState([]);
  const [view, setView] = useState("dashboard");
  const [showMenu, setShowMenu] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  
  const [newUser, setNewUser] = useState({ username: "", email: "", password: "", role: "Cashier" });
  const [editingProduct, setEditingProduct] = useState(null); 
  
  // PERBAIKAN: Kita beri nilai default "1" pada id_category agar database tidak error
  const [newProduct, setNewProduct] = useState({ 
    name_product: "", 
    price: "", 
    image: "", 
    description: "", 
    id_category: 1 
  });
  
  const [user, setUser] = useState({ username: "", role: "" });
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) { 
      navigate("/login"); 
    } else {
      try {
        const decoded = jwtDecode(token);
        const userRole = decoded.role;
        setUser({ username: decoded.username, role: userRole });
        fetchData(token, userRole);
      } catch (err) {
        localStorage.removeItem("token");
        navigate("/login");
      }
    }
  }, [token, navigate]);

  const fetchData = async (t, currentRole) => {
    const config = { headers: { Authorization: `Bearer ${t}` } };
    try {
      const resP = await axios.get("http://localhost:5000/api/products");
      setProducts(resP.data);
      
      if (currentRole && currentRole.toLowerCase() === "admin") {
        const resU = await axios.get("http://localhost:5000/api/users", config);
        setUsers(resU.data);
      }
    } catch (err) { 
      console.error("Fetch error", err);
    }
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const cleanPrice = String(newProduct.price).replace(/[^0-9.]/g, ''); 
      
      const data = { 
        ...newProduct, 
        price: parseFloat(cleanPrice),
        // Kita pastikan id_category terkirim meski tidak ada di input form
        id_category: newProduct.id_category || 1 
      };

      let response;
      if (editingProduct) {
        response = await axios.put(`http://localhost:5000/api/products/${editingProduct.id_product}`, data, config);
      } else {
        response = await axios.post("http://localhost:5000/api/products", data, config);
      }
      
      setShowProductModal(false);
      setEditingProduct(null);
      // Reset form dengan id_category tetap 1
      setNewProduct({ name_product: "", price: "", image: "", description: "", id_category: 1 });
      fetchData(token, user.role);
      alert(response.data.message || "Berhasil!"); 

    } catch (err) { 
      const pesanError = err.response?.data?.message || "Terjadi kesalahan sistem";
      alert("Error: " + pesanError); 
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm("Hapus produk ini?")) {
      try {
        await axios.delete(`http://localhost:5000/api/products/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        fetchData(token, user.role);
      } catch (err) { alert("Gagal hapus"); }
    }
  };

  const handleSubmitUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/api/users", newUser, { headers: { Authorization: `Bearer ${token}` } });
      setShowUserModal(false);
      setNewUser({ username: "", email: "", password: "", role: "Cashier" });
      fetchData(token, user.role);
      alert("User Ditambahkan!");
    } catch (err) { alert("Gagal: " + err.message); }
  };

  const handleToggleUser = async (id, statusNow) => {
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.put(`http://localhost:5000/api/users/toggle/${id}`, { is_active: !statusNow }, config);
      alert(res.data.message || "Status user berhasil diubah!");
      fetchData(token, user.role);
    } catch (err) { 
      alert("Gagal: " + (err.response?.data?.message || "Error")); 
    }
  };

  const s = {
    container: { backgroundColor: "#0a0e1a", minHeight: "100vh", color: "white" },
    navbar: { display: "flex", justifyContent: "space-between", padding: "20px 50px", backgroundColor: "#111827", borderBottom: "2px solid #38bdf8" },
    main: { padding: "40px" },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "30px" },
    overlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.8)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 },
    modal: { backgroundColor: "#111827", padding: "30px", borderRadius: "15px", border: "2px solid #38bdf8", width: "400px" },
    input: { width: "100%", padding: "12px", margin: "10px 0", borderRadius: "8px", background: "#0a0e1a", color: "white", border: "1px solid #374151" },
    table: { width: "100%", borderCollapse: "collapse", marginTop: "20px" }
  };

  return (
    <div style={s.container}>
      <nav style={s.navbar}>
        <div style={{cursor: "pointer", fontWeight: "bold"}} onClick={() => setView("dashboard")}>🌙 CINDY BOOKSTORE</div>
        <button onClick={() => setShowMenu(!showMenu)}>👤 {user.username} ▾</button>
        {showMenu && (
          <div style={{position: "absolute", right: "50px", top: "70px", background: "#111827", padding: "10px", borderRadius: "8px", border: "1px solid #333", zIndex: 100}}>
            <button style={{display: "block", width:"100%", textAlign: "left", marginBottom: "5px"}} onClick={() => {setView("dashboard"); setShowMenu(false)}}>🏠 Dashboard</button>
            {user.role?.toLowerCase() === "admin" && (
              <>
                <button style={{display: "block", width:"100%", textAlign: "left", marginBottom: "5px"}} onClick={() => {setView("produk"); setShowMenu(false)}}>📦 Kelola Produk</button>
                <button style={{display: "block", width:"100%", textAlign: "left", marginBottom: "5px"}} onClick={() => {setView("users"); setShowMenu(false)}}>👥 Kelola Users</button>
              </>
            )}
            <button style={{display: "block", width:"100%", textAlign: "left", color: "red"}} onClick={() => {localStorage.removeItem("token"); navigate("/login")}}>🚪 Logout</button>
          </div>
        )}
      </nav>

      <main style={s.main}>
        {view === "dashboard" && (
          <div style={s.grid}>
            {products.map(p => <ProductCard key={p.id_product} product={p} isCustomer={true} onAddToCart={() => setCart([...cart, p])} />)}
          </div>
        )}

        {view === "produk" && (
          <div>
            <button onClick={() => {
              setEditingProduct(null);
              setNewProduct({ name_product: "", price: "", image: "", description: "", id_category: 1 });
              setShowProductModal(true);
            }} style={{background: "#38bdf8", padding: "10px", marginBottom: "20px", border: "none", borderRadius: "5px", cursor: "pointer"}}>+ Tambah Produk</button>
            <div style={s.grid}>
              {products.map(p => <ProductCard key={p.id_product} product={p} isAdmin={true} onEdit={() => {setEditingProduct(p); setNewProduct(p); setShowProductModal(true)}} onDelete={() => handleDeleteProduct(p.id_product)} />)}
            </div>
          </div>
        )}
{view === "users" && (
  <div>
    <button 
      onClick={() => setShowUserModal(true)} 
      style={{
        background: "#38bdf8", 
        padding: "10px 20px", 
        marginBottom: "20px", 
        border: "none", 
        borderRadius: "5px", 
        cursor: "pointer", 
        color: "white",
        fontWeight: "bold"
      }}
    >
      + Tambah User Baru
    </button>

    <table style={s.table}>
      <thead>
        <tr style={{background: "#1e293b"}}>
          <th style={{padding: "10px"}}>User</th>
          <th>Email</th>
          <th>Role</th>
          <th>Status</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
        {users.map(u => (
          <tr key={u.id_user} style={{textAlign: "center", borderBottom: "1px solid #333"}}>
            <td style={{padding: "10px"}}>{u.username}</td>
            <td>{u.email}</td>
            <td>{u.role}</td>
            <td style={{color: u.is_active ? "#4ade80" : "red"}}>{u.is_active ? "Aktif" : "Nonaktif"}</td>
            <td>
              <button onClick={() => handleToggleUser(u.id_user, u.is_active)} style={{cursor: "pointer", padding: "5px 10px"}}>
                {u.is_active ? "Matikan" : "Aktifkan"}
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)}

{showUserModal && (
  <div style={s.overlay}>
    <div style={s.modal}>
      <h3 style={{marginBottom: "20px"}}>Tambah User Baru</h3>
      <form onSubmit={handleSubmitUser}>
        {/* Input Username */}
        <input 
          style={s.input} 
          placeholder="Username" 
          value={newUser.username} 
          onChange={e => setNewUser({...newUser, username: e.target.value})} 
          required 
        />
        
        {/* Input Email */}
        <input 
          style={s.input} 
          type="email"
          placeholder="Email" 
          value={newUser.email} 
          onChange={e => setNewUser({...newUser, email: e.target.value})} 
          required 
        />

        {/* Input Password */}
        <input 
          style={s.input} 
          type="password"
          placeholder="Password" 
          value={newUser.password} 
          onChange={e => setNewUser({...newUser, password: e.target.value})} 
          required 
        />

        {/* Input Role */}
        <select 
          style={s.input} 
          value={newUser.role} 
          onChange={e => setNewUser({...newUser, role: e.target.value})}
        >
          <option value="Cashier">Kasir</option>
          <option value="Admin">Admin</option>
        </select>

        <button 
          type="submit" 
          style={{
            width: "100%", 
            background: "#38bdf8", 
            padding: "10px", 
            border: "none", 
            borderRadius: "5px", 
            cursor: "pointer", 
            fontWeight: "bold",
            marginTop: "10px"
          }}
        >
          Simpan User
        </button>
        
        <button 
          type="button" 
          onClick={() => setShowUserModal(false)} 
          style={{
            width: "100%", 
            marginTop: "10px", 
            background: "none", 
            color: "white", 
            border: "none", 
            cursor: "pointer"
          }}
        >
          Batal
        </button>
      </form>
    </div>
  </div>
)}
      </main>

      {showProductModal && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <h3>{editingProduct ? "Edit" : "Tambah"} Produk</h3>
            <form onSubmit={handleSubmitProduct}>
              <input style={s.input} placeholder="Nama" value={newProduct.name_product} onChange={e => setNewProduct({...newProduct, name_product: e.target.value})} required />
              <input style={s.input} placeholder="Harga" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} required />
              <input style={s.input} placeholder="URL Gambar" value={newProduct.image} onChange={e => setNewProduct({...newProduct, image: e.target.value})} required />
              <textarea style={{...s.input, height: "80px"}} placeholder="Deskripsi" value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} required />
              <button type="submit" style={{width: "100%", background: "#38bdf8", padding: "10px", border: "none", borderRadius: "5px", cursor: "pointer", fontWeight: "bold"}}>Simpan</button>
              <button type="button" onClick={() => setShowProductModal(false)} style={{width: "100%", marginTop: "10px", background: "none", color: "white", border: "none", cursor: "pointer"}}>Batal</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;