import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function Users() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState({ username: "", password: "", role: "Cashier" });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get("http://localhost:5000/api/users", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error("Gagal mengambil data");
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const token = localStorage.getItem("token");
      // Mengirim kebalikan dari status saat ini
      await axios.put(`http://localhost:5000/api/users/toggle/${id}`, 
        { is_active: !currentStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchUsers(); // Refresh data table
    } catch (error) {
      alert("Gagal mengubah status");
    }
  };

  return (
    <div style={{ padding: "40px", maxWidth: "1000px", margin: "0 auto", color: "white" }}>
      <button onClick={() => navigate("/dashboard")} style={backButtonStyle}>← Kembali</button>
      
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
        <h2>Kelola Pengguna Sistem</h2>
        <button onClick={() => setShowForm(!showForm)} style={addButtonStyle}>
          {showForm ? "Tutup Form" : "+ Tambah User"}
        </button>
      </div>

      {/* Form Tambah User */}
      {showForm && (
        <div style={formContainerStyle}>
          <h3 style={{color: "#333", marginTop: "0"}}>Tambah User Baru</h3>
          <form onSubmit={async (e) => {
            e.preventDefault();
            try {
              const token = localStorage.getItem("token");
              await axios.post("http://localhost:5000/api/users", formData, {
                headers: { Authorization: `Bearer ${token}` }
              });
              setFormData({ username: "", password: "", role: "Cashier" });
              setShowForm(false);
              fetchUsers();
            } catch (err) { alert("Gagal tambah user"); }
          }} style={{display: "flex", gap: "10px", flexWrap: "wrap"}}>
            <input placeholder="Username" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} required style={inputStyle} />
            <input type="password" placeholder="Password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} required style={inputStyle} />
            <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} style={inputStyle}>
              <option value="Cashier">Cashier</option>
              <option value="Admin">Admin</option>
            </select>
            <button type="submit" style={saveButtonStyle}>Simpan</button>
          </form>
        </div>
      )}

{/* Tabel User */}
<table style={tableStyle}>
  <thead>
    <tr style={{ backgroundColor: "#1e293b" }}>
      <th style={thStyle}>Username</th>
      <th style={thStyle}>Email</th> {/* Tambah Header Email */}
      <th style={thStyle}>Role</th>
      <th style={thStyle}>Status</th>
      <th style={thStyle}>Aksi</th>
    </tr>
  </thead>
  <tbody>
    {users.map((u) => (
      <tr key={u.id_user} style={{ borderBottom: "1px solid #334155" }}>
        <td style={tdStyle}>{u.username}</td>
        <td style={tdStyle}>{u.email}</td> {/* Tambah Data Email */}
        <td style={tdStyle}>{u.role}</td>
        <td style={tdStyle}>
          <span style={{ color: u.is_active ? "#2ecc71" : "#e74c3c", fontWeight: "bold" }}>
            {u.is_active ? "● Aktif" : "● Nonaktif"}
          </span>
        </td>
        <td style={tdStyle}>
          <button 
            onClick={() => handleToggleStatus(u.id_user, u.is_active)}
            style={{
              ...toggleButtonStyle, 
              backgroundColor: u.is_active ? "#e74c3c" : "#2ecc71",
              width: "120px"
            }}
          >
            {u.is_active ? "Nonaktifkan" : "Aktifkan"}
          </button>
        </td>
      </tr>
    ))}
  </tbody>
</table>
    </div>
  );
}

// Styling tetap sama seperti sebelumnya, pastikan warna tombol kontras
const backButtonStyle = { color: "#38bdf8", background: "none", border: "none", cursor: "pointer", marginBottom: "20px" };
const addButtonStyle = { padding: "10px", backgroundColor: "#38bdf8", border: "none", borderRadius: "5px", cursor: "pointer", fontWeight: "bold" };
const formContainerStyle = { background: "#f8fafc", padding: "20px", borderRadius: "10px", marginBottom: "20px" };
const inputStyle = { padding: "10px", borderRadius: "5px", border: "1px solid #cbd5e1", flex: "1" };
const saveButtonStyle = { padding: "10px 20px", backgroundColor: "#0f172a", color: "white", border: "none", borderRadius: "5px", cursor: "pointer" };
const tableStyle = { width: "100%", borderCollapse: "collapse", background: "#0f172a", borderRadius: "10px", overflow: "hidden" };
const thStyle = { padding: "15px", textAlign: "left", color: "#38bdf8" };
const tdStyle = { padding: "15px" };
const toggleButtonStyle = { padding: "8px", color: "white", border: "none", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", transition: "0.3s" };

export default Users;