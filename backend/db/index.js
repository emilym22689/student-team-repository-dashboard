import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new DatabaseSync(path.join(__dirname, 'data.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS github_users (
    username     TEXT PRIMARY KEY,   -- lowercased lookup key
    login        TEXT NOT NULL,
    avatar_url   TEXT,
    created_at   TEXT,
    followers    INTEGER,
    public_repos INTEGER,
    fetched_at   INTEGER NOT NULL    -- ms since epoch of the last GitHub fetch
  )
`);

const selectUser = db.prepare('SELECT * FROM github_users WHERE username = ?');
const upsertUser = db.prepare(`
  INSERT INTO github_users
    (username, login, avatar_url, created_at, followers, public_repos, fetched_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(username) DO UPDATE SET
    login = excluded.login,
    avatar_url = excluded.avatar_url,
    created_at = excluded.created_at,
    followers = excluded.followers,
    public_repos = excluded.public_repos,
    fetched_at = excluded.fetched_at
`);

/** Returns the saved user, or null if not in the database. */
export function findUser(username) {
  const row = selectUser.get(username.toLowerCase());
  if (!row) return null;
  return {
    login: row.login,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    followers: row.followers,
    publicRepos: row.public_repos,
  };
}

/** Inserts or refreshes a user. */
export function saveUser(username, user) {
  upsertUser.run(
    username.toLowerCase(),
    user.login,
    user.avatarUrl,
    user.createdAt,
    user.followers,
    user.publicRepos,
    Date.now(),
  );
}
