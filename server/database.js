
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Check environment variables
console.log("DB User:", process.env.DB_USER);
console.log("DB Password Loaded:", !!process.env.DB_PASSWORD);
console.log(
  "DB Password Length:",
  process.env.DB_PASSWORD?.length
);

// Create MySQL connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "ai_frontend_generator",
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test database connection
try {
  const connection = await db.getConnection();

  console.log("--------------------------------");
  console.log("MySQL Connected Successfully!");
  console.log("Database: ai_frontend_generator");
  console.log("--------------------------------");

  connection.release();

} catch (error) {
  console.error("--------------------------------");
  console.error("MySQL Connection Failed!");
  console.error("Error Code:", error.code);
  console.error("Error Message:", error.message);
  console.error("--------------------------------");
}

export default db;
