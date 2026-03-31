const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",        
  host: "localhost",
  database: "db_tokoo_bukuu", 
  password: "postgres",
  port: 5432,
});

module.exports = pool;