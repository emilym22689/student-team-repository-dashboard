import express from 'express';
import { findUser, saveUser, findRepos, saveRepos } from '../db/index.js';
const router = express.Router();

function githubHeaders() {
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

// The schema has no columns for these account stats, so they are kept in
// memory for a few minutes instead of in Postgres.
const STATS_TTL_MS = 10 * 60 * 1000;
const statsCache = new Map(); // lowercased username -> { stats, at }

/* GET /api/github/users/:username */
router.get('/users/:username', async (req, res) => {
  const { username } = req.params;
  const key = username.toLowerCase();

  // 1. check the database first (skipped when the UI asks for a refresh)
  if (req.query.refresh !== 'true') {
    try {
      const saved = await findUser(username);
      const hit = statsCache.get(key);
      if (saved && hit && Date.now() - hit.at < STATS_TTL_MS) {
        return res.json({
          login: saved.login,
          avatarUrl: saved.avatarUrl,
          extras: saved.extras,
          ...hit.stats,
        });
      }
    } catch (err) {
      console.error('database read failed:', err);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  // 2. not in the database (or refresh requested): call GitHub
  try {
    const gh = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}`,
      { headers: githubHeaders() },
    );
    if (!gh.ok) {
      return res.status(gh.status).json({ error: `GitHub returned ${gh.status}` });
    }
    const u = await gh.json();
    const stats = {
      createdAt: u.created_at,
      followers: u.followers,
      publicRepos: u.public_repos,
    };

    // 3. save it for next time
    await saveUser({
      githubId: u.id,
      login: u.login,
      displayName: u.name || u.login,
      avatarUrl: u.avatar_url,
    });
    statsCache.set(key, { stats, at: Date.now() });
    // saveUser never touches the owner's edits, so read them back
    const saved = await findUser(u.login);
    res.json({ login: u.login, avatarUrl: u.avatar_url, extras: saved?.extras, ...stats });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to reach GitHub or the database' });
  }
});

/* GET /api/github/users/:username/repos  (forks are hidden) */
router.get('/users/:username/repos', async (req, res) => {
  const { username } = req.params;

  // 1. check the database first (skipped when the UI asks for a refresh)
  if (req.query.refresh !== 'true') {
    try {
      const cached = await findRepos(username);
      if (cached) return res.json(cached);
    } catch (err) {
      console.error('database read failed:', err);
      return res.status(500).json({ error: 'Database error' });
    }
  }

  // 2. not in the database (or refresh requested): call GitHub
  try {
    const gh = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      { headers: githubHeaders() },
    );
    if (!gh.ok) {
      return res.status(gh.status).json({ error: `GitHub returned ${gh.status}` });
    }
    const list = await gh.json();
    const repos = list
      .filter((r) => !r.fork)
      .map((r) => ({
        githubRepoId: r.id,
        name: r.name,
        description: r.description,
        url: r.html_url,
        updatedAt: r.updated_at,
      }));

    // 3. save it for next time (the owner comes with every repo)
    if (list.length > 0) {
      const o = list[0].owner;
      await saveRepos(
        { githubId: o.id, login: o.login, displayName: o.login, avatarUrl: o.avatar_url },
        repos,
      );
      // answer from the database so the owner's saved edits (role, tags,
      // visibility, ...) are included, not lost on a refresh
      const saved = await findRepos(username);
      if (saved) return res.json(saved);
    }
    res.json(
      repos.map(({ name, description, url, updatedAt }) => ({
        name, description, url, updatedAt,
      })),
    );
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to reach GitHub or the database' });
  }
});

/* GET /api/github/repos/:owner/:repo/details  (readme, languages, last 3 commits) */
router.get('/repos/:owner/:repo/details', async (req, res) => {
  const base = `https://api.github.com/repos/${encodeURIComponent(req.params.owner)}/${encodeURIComponent(req.params.repo)}`;
  const get = (path, headers = githubHeaders()) => fetch(`${base}${path}`, { headers });

  try {
    const [readmeRes, langRes, commitRes] = await Promise.all([
      get('/readme', { ...githubHeaders(), Accept: 'application/vnd.github.raw+json' }),
      get('/languages'),
      get('/commits?per_page=3'),
    ]);

    // a missing README (404) or empty repo (409 on commits) is normal, not an error
    const failed = [langRes, commitRes].find((r) => !r.ok && r.status !== 409);
    if (failed) {
      return res.status(failed.status).json({ error: `GitHub returned ${failed.status}` });
    }

    const readme = readmeRes.ok ? await readmeRes.text() : null;
    const languages = await langRes.json(); // { JavaScript: 12345, CSS: 678 } in bytes
    const total = Object.values(languages).reduce((a, b) => a + b, 0);
    const languageList = Object.entries(languages).map(([name, bytes]) => ({
      name,
      bytes,
      percent: total ? Math.round((bytes / total) * 1000) / 10 : 0,
    }));
    const commits = commitRes.ok
      ? (await commitRes.json()).map((c) => ({
          sha: c.sha,
          message: c.commit.message.split('\n')[0],
          author: c.commit.author?.name ?? c.author?.login ?? 'Unknown',
          date: c.commit.author?.date,
          url: c.html_url,
        }))
      : [];

    res.json({ readme, languages: languageList, commits });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Failed to reach GitHub' });
  }
});

export default router;
