import dotenv from "dotenv";
import pg from "pg";
import { fileURLToPath } from "node:url";

// Load the .env file from the project root (one folder up from backend/)
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

export const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// which repos to show for this user
export async function getVisibleRepos(githubLogin) {
  const { rows } = await pool.query(
    `SELECT r.id,
            r.name,
            r.description AS repo_description,
            s.description AS description,
            s.role,
            s.tags
     FROM repos r
     JOIN users u ON u.id = r.owner_id
     JOIN repo_settings s ON s.repo_id = r.id
     WHERE u.github_username = $1 AND s.visibility = true
     ORDER BY s.display_order NULLS LAST, r.id`,
    [githubLogin]
  );
  return rows;
}