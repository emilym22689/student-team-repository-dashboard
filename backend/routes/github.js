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

/* GET /api/github/users/:username */
router.get('/users/:username', async (req, res) => {
  const { username } = req.params;

  // 1. check the database first (skipped when the UI asks for a refresh)
  if (req.query.refresh !== 'true') {
    const cached = findUser(username);
    if (cached) return res.json(cached);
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
    const user = {
      login: u.login,
      avatarUrl: u.avatar_url,
      createdAt: u.created_at,
      followers: u.followers,
      publicRepos: u.public_repos,
    };

    // 3. save it for next time
    saveUser(username, user);
    res.json(user);
  } catch {
    res.status(502).json({ error: 'Failed to reach GitHub' });
  }
});

/* GET /api/github/users/:username/repos  (forks are hidden) */
router.get('/users/:username/repos', async (req, res) => {
  const { username } = req.params;

  // 1. check the database first (skipped when the UI asks for a refresh)
  if (req.query.refresh !== 'true') {
    const cached = findRepos(username);
    if (cached) return res.json(cached);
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
        name: r.name,
        description: r.description,
        url: r.html_url,
        language: r.language,
        stars: r.stargazers_count,
        forks: r.forks_count,
        updatedAt: r.updated_at,
      }));

    // 3. save it for next time
    saveRepos(username, repos);
    res.json(repos);
  } catch {
    res.status(502).json({ error: 'Failed to reach GitHub' });
  }
});

export default router;
