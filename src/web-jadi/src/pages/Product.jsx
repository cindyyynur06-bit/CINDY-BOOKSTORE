import { useState } from "react"; 
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Register() {
  const [form, setForm] = useState({ username: "", password: "", email: "", role: "Cashier" });
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      // Mengirim data ke endpoint users (sesuai server.js kamu)
      await axios.post("http://localhost:5000/api/users", form);
      alert("Pendaftaran Berhasil! Silakan Login.");
      navigate("/login");
    } catch (err) { 
      alert(err.response?.data?.message || "Gagal Register"); 
    }
  };

  return (
    <div className="auth-container" style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "#0a0e1a", color: "white" }}>
      <div className="auth-card" style={{ background: "#111827", padding: "30px", borderRadius: "15px", border: "1px solid #38bdf8", width: "350px" }}>
        <h2 style={{ textAlign: "center" }}>Daftar Akun</h2>
        <form onSubmit={handleRegister} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          <input 
            style={{ padding: "10px", borderRadius: "5px", color: "black" }} 
            placeholder="Username baru" 
            onChange={e => setForm({...form, username: e.target.value})} 
            required 
          />
          <input 
            type="email"
            style={{ padding: "10px", borderRadius: "5px", color: "black" }} 
            placeholder="Email Aktif" 
            onChange={e => setForm({...form, email: e.target.value})} 
            required 
          />
          <input 
            type="password" 
            style={{ padding: "10px", borderRadius: "5px", color: "black" }} 
            placeholder="Password" 
            onChange={e => setForm({...form, password: e.target.value})} 
            required 
          />
          <button type="submit" style={{ padding: "10px", backgroundColor: "#38bdf8", border: "none", borderRadius: "5px", fontWeight: "bold", cursor: "pointer", color: "white" }}>Buat Akun</button>
        </form>
      </div>
    </div>
  );
}

export default Register;