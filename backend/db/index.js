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
    `SELECT github_id, github_username, avatar_url,
            description, contact_email, tags, avatar_override
       FROM users WHERE lower(github_username) = lower($1)`,
    [username],
  );
  if (rows.length === 0) return null;
  return {
    githubId: Number(rows[0].github_id),
    login: rows[0].github_username,
    avatarUrl: rows[0].avatar_url,
    // the owner's own edits; the frontend merges these over the GitHub data
    extras: {
      description: rows[0].description ?? '',
      contact: rows[0].contact_email ?? '',
      tags: rows[0].tags ?? [],
      avatarUrl: rows[0].avatar_override ?? '',
    },
  };
}

/** Inserts or refreshes a user. */
export async function saveUser(user) {
  await upsertUser(pool, user);
}

/** Returns the saved repos for a user, or null if none are saved. */
export async function findRepos(username) {
  const { rows } = await pool.query(
    `SELECT r.name, r.description, r.last_updated, u.github_username,
            s.visibility, s.role, s.tags, s.status,
            s.description AS custom_description
       FROM repos r
       JOIN users u ON u.id = r.owner_id
       LEFT JOIN repo_settings s ON s.repo_id = r.id
      WHERE lower(u.github_username) = lower($1)
      ORDER BY r.last_updated DESC`,
    [username],
  );
  if (rows.length === 0) return null;
  return rows.map((row) => ({
    name: row.name,
    // the owner's own description wins over the GitHub one once they wrote it
    description: row.custom_description ?? row.description,
    url: `https://github.com/${row.github_username}/${row.name}`,
    updatedAt: row.last_updated,
    // null = the owner never chose; the frontend decides the default
    visibility: row.visibility,
    role: row.role ?? '',
    tags: row.tags ?? [],
    status: row.status ?? 'In progress',
  }));
}

/**
 * Saves the owner's edits to their profile. Only the keys present in
 * `fields` are written (description, contact, tags, avatarUrl).
 * Returns false if the user is not in the database.
 */
export async function saveProfileExtras(username, fields) {
  const columns = {
    description: 'description',
    contact: 'contact_email',
    tags: 'tags',
    avatarUrl: 'avatar_override',
  };
  const sets = [];
  const values = [username];
  for (const [key, column] of Object.entries(columns)) {
    if (key in fields) {
      values.push(fields[key]);
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) return true;
  const { rowCount } = await pool.query(
    `UPDATE users SET ${sets.join(', ')} WHERE lower(github_username) = lower($1)`,
    values,
  );
  return rowCount > 0;
}

/**
 * Saves the owner's edits to one repo (role, description, status,
 * visibility, tags). Only the keys present in `fields` are written; the
 * repo_settings row is created on first save. Returns false if the repo is
 * not in the database.
 */
export async function saveRepoSettings(owner, repoName, fields) {
  const { rows } = await pool.query(
    `SELECT r.id FROM repos r
       JOIN users u ON u.id = r.owner_id
      WHERE lower(u.github_username) = lower($1) AND r.name = $2`,
    [owner, repoName],
  );
  if (rows.length === 0) return false;
  const repoId = rows[0].id;

  // column names come from this fixed list, never from the request
  const keys = ['role', 'description', 'status', 'visibility', 'tags'].filter(
    (key) => key in fields,
  );
  if (keys.length === 0) return true;
  const values = [repoId, ...keys.map((key) => fields[key])];
  await pool.query(
    `INSERT INTO repo_settings (repo_id, ${keys.join(', ')})
     VALUES ($1, ${keys.map((_, i) => `$${i + 2}`).join(', ')})
     ON CONFLICT (repo_id) DO UPDATE SET
       ${keys.map((key) => `${key} = EXCLUDED.${key}`).join(', ')}`,
    values,
  );
  return true;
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
