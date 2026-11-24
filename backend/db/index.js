import pg from 'pg';

// Postgres schema lives in backend/database/schema.sql (users, repos,
// repo_settings). docker-compose applies it on first start.
const env = (key, fallback) => (process.env[key] ?? fallback).trim();

const pool = new pg.Pool({
  host: env('DB_HOST', 'localhost'),
  port: Number(env('DB_PORT', '5432')),
  user: env('DB_USER', 'postgres'),
  password: env('DB_PASSWORD', 'devpass'),
  database: env('DB_NAME', 'portfolio'),
  // hosted Postgres (RDS, Supabase, ...) usually requires TLS; set DB_SSL=true
  ssl: env('DB_SSL', 'false') === 'true' ? { rejectUnauthorized: false } : false,
  // Lambda runs many short-lived instances, so keep pools tiny
  max: Number(env('DB_POOL_MAX', '5')),
});

/**
 * Inserts or refreshes a user keyed by github_id. display_name is only set
 * on first insert so a name edited in the portfolio is never overwritten;
 * description and contact_email are never touched here.
 * Returns the users.id.
 */
async function upsertUser(db, { githubId, login, displayName, avatarUrl }) {
  const { rows } = await db.query(
    `INSERT INTO users (github_id, github_username, display_name, avatar_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (github_id) DO UPDATE SET
       github_username = EXCLUDED.github_username,
       avatar_url      = EXCLUDED.avatar_url,
       display_name    = COALESCE(users.display_name, EXCLUDED.display_name)
     RETURNING id`,
    [githubId, login, displayName, avatarUrl],
  );
  return rows[0].id;
}

/** Returns the saved user, or null if not in the database. */
export async function findUser(username) {
  const { rows } = await pool.query(
    `SELECT github_id, github_username, avatar_url
       FROM users WHERE lower(github_username) = lower($1)`,
    [username],
  );
  if (rows.length === 0) return null;
  return {
    githubId: Number(rows[0].github_id),
    login: rows[0].github_username,
    avatarUrl: rows[0].avatar_url,
  };
}

/** Inserts or refreshes a user. */
export async function saveUser(user) {
  await upsertUser(pool, user);
}

/** Returns the saved repos for a user, or null if none are saved. */
export async function findRepos(username) {
  const { rows } = await pool.query(
    `SELECT r.name, r.description, r.last_updated, u.github_username
       FROM repos r
       JOIN users u ON u.id = r.owner_id
      WHERE lower(u.github_username) = lower($1)
      ORDER BY r.last_updated DESC`,
    [username],
  );
  if (rows.length === 0) return null;
  return rows.map((row) => ({
    name: row.name,
    description: row.description,
    url: `https://github.com/${row.github_username}/${row.name}`,
    updatedAt: row.last_updated,
  }));
}

/**
 * Syncs a user's repos with the given list. Repos are upserted by
 * github_repo_id (never delete-and-reinsert) so repo_settings rows, which
 * cascade from repos, survive a refresh. Repos no longer in the list are
 * removed.
 */
export async function saveRepos(owner, repos) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ownerId = await upsertUser(client, owner);
    for (const r of repos) {
      await client.query(
        `INSERT INTO repos (owner_id, github_repo_id, name, description, last_updated)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (github_repo_id) DO UPDATE SET
           owner_id     = EXCLUDED.owner_id,
           name         = EXCLUDED.name,
           description  = EXCLUDED.description,
           last_updated = EXCLUDED.last_updated`,
        [ownerId, r.githubRepoId, r.name, r.description, r.updatedAt],
      );
    }
    await client.query(
      `DELETE FROM repos
        WHERE owner_id = $1 AND NOT (github_repo_id = ANY($2::bigint[]))`,
      [ownerId, repos.map((r) => r.githubRepoId)],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
