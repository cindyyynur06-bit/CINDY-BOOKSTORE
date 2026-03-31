# 📚 API Toko Buku

API untuk sistem manajemen toko buku dengan fitur lengkap untuk admin dan kasir.

## Fitur

- **Authentication** dengan JWT
- **Manajemen User** (Admin & Kasir)
- **Manajemen Kategori Buku**
- **Manajemen Produk Buku**
- **Transaksi Penjualan**
- **Role-based Access Control**
- **Auto-hash password** menggunakan bcryptjs

## Instalasi

1. Install dependencies: `npm install`
2. Setup database: `npm run init-db`
3. Jalankan aplikasi: `npm run dev`

## Default Users

- **Admin**: username: `admin`, password: `admin123`
- **Kasir**: username: `kasir`, password: `kasir123`

## Database Setup

### PostgreSQL Configuration
```sql
CREATE DATABASE db_tokoo_bukuu;
CREATE USER postgres WITH PASSWORD 'postgres';
GRANT ALL PRIVILEGES ON DATABASE db_tokoo_bukuu TO postgres;
```

### Auto Setup
```bash
npm run init-db
```

## API Endpoints

### Authentication
- `POST /auth/login` - Login
- `POST /auth/refresh-token` - Refresh token
- `POST /auth/logout` - Logout

### User Management (Admin only)
- `GET /profile` - Get user profile
- `POST /register` - Register new user (auto-hash password)
- `PUT /deactivate-user` - Deactivate user

### Categories (Admin only)
- `GET /categories` - Get all categories
- `GET /categories/:id` - Get category by ID
- `POST /categories` - Create new category
- `PUT /categories/:id` - Update category
- `DELETE /categories/:id` - Delete category

### Products (Admin only)
- `GET /products` - Get all products
- `GET /products/:id` - Get product by ID
- `POST /products` - Create new product
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product

### Transactions (Admin & Kasir)
- `GET /transactions` - Get all transactions
- `GET /transactions/:id` - Get transaction by ID
- `POST /transactions` - Create new transaction
- `PUT /transactions/:id` - Update transaction

## Contoh Penggunaan API

### 1. Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

### 2. Get Products (with token)
```bash
curl -X GET http://localhost:3000/products \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3. Create Product
```bash
curl -X POST http://localhost:3000/products \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Novel Laskar Pelangi", "price": 75000, "stock": 50, "category_id": 1}'
```

## Struktur Project

```
src/
├── controllers/
│   ├── authController.js
│   ├── categoryController.js
│   ├── productController.js
│   ├── transactionController.js
│   └── userController.js
├── db/
│   ├── pool.js
│   └── init.js
├── middleware/
│   ├── auth.js
│   └── role.js
├── routes/
│   ├── authRoutes.js
│   ├── categoryRoutes.js
│   ├── productRoutes.js
│   ├── transactionRoutes.js
│   └── userRoutes.js
└── index.js
```

## File Environment (.env)

```env
DB_HOST=localhost
DB_NAME=db_tokoo_bukuu
DB_USER=postgres
DB_PASSWORD=postgres
DB_PORT=5432
JWT_SECRET=your-secret-key
PORT=3000
```

## Troubleshooting

### Database Error
```bash
# Restart PostgreSQL
sudo service postgresql restart

# Check connection
psql -h localhost -U postgres -d db_tokoo_bukuu
```

### Port Already in Use
```bash
# Kill process on port 3000
sudo lsof -ti:3000 | xargs kill -9
```

### Module Not Found
```bash
rm -rf node_modules
npm install
```

## Scripts

```bash
npm run dev      # Development mode
npm start        # Production mode
npm run init-db  # Initialize database
```

## Server URL
```
Development: http://localhost:3000
```

**SELESAI!** API siap digunakan untuk sistem manajemen toko buku. 🚀