import React, { useState } from "react"; 
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

function Register() {
  // Menambahkan role ke dalam state, default adalah 'Cashier'
  const [form, setForm] = useState({ 
    username: "", 
    password: "", 
    email: "", 
    role: "Cashier" 
  });
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      // Mengirim data form (termasuk role) ke backend
      const response = await axios.post("http://localhost:5000/api/users", form);
      
      if (response.data.success) {
        alert("Pendaftaran Berhasil sebagai " + form.role + "!");
        navigate("/login");
      }
    } catch (err) { 
      // Mengambil pesan error dari backend jika ada (misal: username sudah ada)
      alert(err.response?.data?.message || "Gagal Register"); 
    }
  };

  // Styling agar senada dengan tema Cindy Bookstore
  const s = {
    container: { display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "#0a0e1a", color: "white", fontFamily: "Arial" },
    card: { background: "#111827", padding: "30px", borderRadius: "15px", border: "1px solid #3b82f6", width: "350px", boxShadow: "0 4px 15px rgba(0,0,0,0.5)" },
    input: { padding: "12px", borderRadius: "8px", border: "1px solid #374151", backgroundColor: "#1f2937", color: "white", width: "100%", boxSizing: "border-box", marginBottom: "10px" },
    select: { padding: "12px", borderRadius: "8px", border: "1px solid #374151", backgroundColor: "#1f2937", color: "white", width: "100%", marginBottom: "15px", cursor: "pointer" },
    button: { padding: "12px", backgroundColor: "#6366f1", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer", color: "white", width: "100%" }
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <h2 style={{ textAlign: "center", marginBottom: "20px" }}>CINDY BOOKSTORE</h2>
        <p style={{ textAlign: "center", fontSize: "14px", color: "#9ca3af", marginBottom: "20px" }}>Daftar Akun Baru</p>
        
        <form onSubmit={handleRegister}>
          <input 
            style={s.input} 
            placeholder="Username" 
            onChange={e => setForm({...form, username: e.target.value})} 
            required 
          />
          <input 
            type="email"
            style={s.input} 
            placeholder="Email" 
            onChange={e => setForm({...form, email: e.target.value})} 
            required 
          />
          <input 
            type="password" 
            style={s.input} 
            placeholder="Password" 
            onChange={e => setForm({...form, password: e.target.value})} 
            required 
          />

          <label style={{ fontSize: "12px", color: "#60a5fa", display: "block", marginBottom: "5px" }}>Pilih Role:</label>
          <select 
            style={s.select} 
            value={form.role} 
            onChange={e => setForm({...form, role: e.target.value})}
          >
            <option value="Cashier">Kasir</option>
            <option value="Admin">Admin</option>
          </select>

          <button type="submit" style={s.button}>Buat Akun</button>
        </form>

        <p style={{ textAlign: "center", marginTop: "20px", fontSize: "14px", color: "#9ca3af" }}>
          Sudah punya akun? <Link to="/login" style={{ color: "#3b82f6", textDecoration: "none" }}>Masuk</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;