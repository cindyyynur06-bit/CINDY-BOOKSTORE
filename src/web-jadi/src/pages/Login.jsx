import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom"; 

function Login({ onLogin }) {
  const [username, setUsername] = useState(""); 
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const StarBackground = useMemo(() => {
    const starArray = Array.from({ length: 50 });
    return starArray.map((_, i) => (
      <div key={i} className="star-static" style={{
          top: `${Math.random() * 100}%`, left: `${Math.random() * 100}%`,
          fontSize: `${Math.random() * 14 + 4}px`, animation: `twinkleOnly ${Math.random() * 2 + 2}s infinite`,
          opacity: Math.random(),
        }}> {i % 3 === 0 ? "✨" : "⭐"} </div>
    ));
  }, []);

  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700;800&display=swap');
      @keyframes twinkleOnly { 0%, 100% { opacity: 0.3; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1); } }
      @keyframes moonFloat { 0%, 100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-20px) rotate(5deg); } }
      .star-static { position: absolute; color: white; user-select: none; pointer-events: none; }
      .moon-decor { position: absolute; user-select: none; pointer-events: none; filter: drop-shadow(0 0 15px rgba(255, 255, 255, 0.2)); }
    `;
    document.head.appendChild(style);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      // REVISI: URL diubah ke /api/auth/login sesuai server.js
      const response = await axios.post("http://localhost:5000/api/auth/login", { 
        username: username, 
        password: password 
      });
      
      if (response.data.success) { // Cek response.data.success sesuai server.js
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("username", response.data.user.username); 
        localStorage.setItem("role", response.data.user.role);
        
        alert(`Selamat datang, ${response.data.user.username}!`);
        if (onLogin) onLogin(); 
        navigate("/dashboard");
      }
    } catch (error) {
      alert(error.response?.data?.message || "Login gagal");
    }
  };

  return (
    <div style={containerStyle}>
      {StarBackground}
      <div className="moon-decor" style={{ top: '10%', left: '10%', fontSize: '80px', animation: 'moonFloat 6s ease-in-out infinite' }}>🌙</div>
      <div className="moon-decor" style={{ bottom: '10%', right: '10%', fontSize: '60px', animation: 'moonFloat 8s ease-in-out infinite' }}>🌙</div>
      
      <div style={loginCardStyle}>
        <h1 style={titleStyle}>CINDY BOOKSTORE</h1>
        <form onSubmit={handleLogin} style={formStyle}>
          <div style={inputGroup}>
            <label style={labelStyle}>Username</label>
            <input 
              type="text" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              style={inputStyle} 
              required 
              placeholder="Masukkan username" 
            />
          </div>
          <div style={inputGroup}>
            <label style={labelStyle}>Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              style={inputStyle} 
              required 
              placeholder="••••••••" 
            />
          </div>
          <button type="submit" style={buttonStyle}>Sign In</button>
        </form>
        <p style={registerTextStyle}>
          Belum punya akun? <Link to="/register" style={linkStyle}>Daftar</Link>
        </p>
      </div>
    </div>
  );
}

const containerStyle = { height: "100vh", width: "100vw", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a", position: "relative", overflow: "hidden", fontFamily: "'Plus Jakarta Sans', sans-serif" };
const loginCardStyle = { width: "90%", maxWidth: "380px", padding: "40px", backgroundColor: "rgba(255, 255, 255, 0.03)", backdropFilter: "blur(15px)", borderRadius: "25px", border: "1px solid rgba(255, 255, 255, 0.1)", zIndex: 1, textAlign: "center" };
const titleStyle = { fontSize: "26px", fontWeight: "800", color: "#ffffff", marginBottom: "30px" };
const formStyle = { display: "flex", flexDirection: "column", gap: "20px", textAlign: "left" };
const inputGroup = { display: "flex", flexDirection: "column", gap: "8px" };
const labelStyle = { fontSize: "12px", fontWeight: "700", color: "#cbd5e1", textTransform: "uppercase" };
const inputStyle = { width: "100%", padding: "14px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", fontSize: "15px", color: "#ffffff", backgroundColor: "rgba(255, 255, 255, 0.05)", boxSizing: "border-box", outline: "none" };
const buttonStyle = { marginTop: "10px", padding: "16px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, #6c5ce7, #4834d4)", color: "white", fontSize: "16px", fontWeight: "800", cursor: "pointer", transition: "transform 0.2s" };
const registerTextStyle = { marginTop: "25px", color: "#cbd5e1", fontSize: "14px" };
const linkStyle = { color: "#6c5ce7", textDecoration: "none", fontWeight: "700", marginLeft: "5px", transition: "color 0.2s" };

export default Login;