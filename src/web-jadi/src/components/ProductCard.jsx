import React from 'react';

function ProductCard({ product, isAdmin, onAddToCart, onDelete, onEdit, isCustomer }) {
  const s = {
    card: { 
      backgroundColor: "#111827", 
      borderRadius: "15px", 
      overflow: "hidden", 
      border: "1px solid #1f2937", 
      transition: "0.3s", 
      display: "flex", 
      flexDirection: "column",
      height: "100%" // Memastikan tinggi card seragam
    },
    img: { 
      width: "100%", 
      height: "300px", 
      objectFit: "cover",
      borderBottom: "1px solid #1f2937"
    },
    content: { 
      padding: "20px", 
      flex: 1, 
      display: "flex", 
      flexDirection: "column",
      justifyContent: "space-between" 
    },
    title: { 
      fontSize: "1.2rem", 
      fontWeight: "bold", 
      margin: "0 0 10px", 
      color: "#f8fafc",
      display: "-webkit-box",
      WebkitLineClamp: 2, // Batasi judul max 2 baris
      WebkitBoxOrient: "vertical",
      overflow: "hidden"
    },
    desc: { 
      fontSize: "0.85rem", 
      color: "#94a3b8", 
      marginBottom: "15px", 
      lineHeight: "1.4",
      display: "-webkit-box",
      WebkitLineClamp: 3, // Batasi deskripsi max 3 baris biar rapi
      WebkitBoxOrient: "vertical",
      overflow: "hidden"
    },
    price: { 
      fontSize: "1.2rem", 
      color: "#38bdf8", 
      fontWeight: "bold", 
      marginBottom: "15px" 
    },
    btnCart: { 
      width: "100%",
      backgroundColor: "#38bdf8", 
      color: "#000", 
      border: "none", 
      padding: "12px", 
      borderRadius: "8px", 
      fontWeight: "bold", 
      cursor: "pointer",
      transition: "0.2s"
    },
    btnEdit: { 
      width: "100%",
      backgroundColor: "#facc15", 
      color: "#000", 
      border: "none", 
      padding: "10px", 
      borderRadius: "8px", 
      fontWeight: "bold", 
      cursor: "pointer",
      marginBottom: "8px"
    },
    btnDelete: { 
      width: "100%",
      backgroundColor: "#ef4444", 
      color: "white", 
      border: "none", 
      padding: "10px", 
      borderRadius: "8px", 
      fontWeight: "bold", 
      cursor: "pointer"
    }
  };

  return (
    <div style={s.card}>
      {/* Gambar Produk */}
      <img 
        src={product.image || 'https://via.placeholder.com/300x400?text=No+Image'} 
        alt={product.name_product} 
        style={s.img} 
      />

      <div style={s.content}>
        <div>
          <h3 style={s.title}>{product.name_product}</h3>
          <p style={s.desc}>
            {product.description || "Buku berkualitas untuk menambah wawasan dan imajinasi Anda setiap hari."}
          </p>
        </div>

        <div style={{ marginTop: "auto" }}>
          <p style={s.price}>Rp {Number(product.price).toLocaleString('id-ID')}</p>

          {/* Tampilan untuk Admin (Kelola Produk) */}
          {isAdmin && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <button 
                style={s.btnEdit} 
                onClick={() => onEdit(product)}
              >
                ✏️ Edit Produk
              </button>
              <button 
                style={s.btnDelete} 
                onClick={() => onDelete(product.id_product)}
              >
                🗑️ Hapus Produk
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductCard;