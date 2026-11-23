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

db.exec(`
  CREATE TABLE IF NOT EXISTS github_repos (
    username    TEXT NOT NULL,       -- lowercased owner
    name        TEXT NOT NULL,
    description TEXT,
    url         TEXT,
    language    TEXT,
    stars       INTEGER,
    forks       INTEGER,
    updated_at  TEXT,
    fetched_at  INTEGER NOT NULL,
    PRIMARY KEY (username, name)
  )
`);

const selectRepos = db.prepare(
  'SELECT * FROM github_repos WHERE username = ? ORDER BY updated_at DESC',
);
const deleteRepos = db.prepare('DELETE FROM github_repos WHERE username = ?');
const insertRepo = db.prepare(`
  INSERT INTO github_repos
    (username, name, description, url, language, stars, forks, updated_at, fetched_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

/** Returns the saved repos for a user, or null if none are saved. */
export function findRepos(username) {
  const rows = selectRepos.all(username.toLowerCase());
  if (rows.length === 0) return null;
  return rows.map((row) => ({
    name: row.name,
    description: row.description,
    url: row.url,
    language: row.language,
    stars: row.stars,
    forks: row.forks,
    updatedAt: row.updated_at,
  }));
}

/** Replaces a user's saved repos with the given list. */
export function saveRepos(username, repos) {
  const key = username.toLowerCase();
  const now = Date.now();
  db.exec('BEGIN');
  try {
    deleteRepos.run(key);
    for (const r of repos) {
      insertRepo.run(
        key, r.name, r.description, r.url, r.language,
        r.stars, r.forks, r.updatedAt, now,
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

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
