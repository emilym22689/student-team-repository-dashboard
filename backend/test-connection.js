import dotenv from 'dotenv';
import pg from 'pg';
import {fileURLToPath} from 'node:url';


// Load the .env file from the project root (one folder up from backend/)
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

try {
  const time = await pool.query("SELECT now() AS time");
  console.log("Connected! Database time:", time.rows[0].time);

  const users = await pool.query("SELECT github_username FROM users");
  console.log("Users:", users.rows);
} catch (err) {
  console.error("Connection failed:", err.message);
} finally {
  await pool.end();
}