// backend/src/db.js
import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pkg;

const host = process.env.DB_HOST || "localhost";
const local = ["localhost", "127.0.0.1", "::1"].includes(host);
const ssl = process.env.DB_SSL === "false" || (local && !process.env.DB_SSL)
  ? false
  : { rejectUnauthorized: process.env.DB_SSL === "verify-full" };

const pool = new Pool({
  host,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 5432,
  ssl,
  connectionTimeoutMillis: 10000,
});

pool.on("connect", () => {
  console.log("🟢 Conectado a PostgreSQL");
});

export default pool;
