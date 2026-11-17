import express from 'express';
import { findUser, saveUser } from '../db/index.js';
const router = express.Router();

/* GET /api/github/users/:username */
router.get('/users/:username', async (req, res) => {
  const { username } = req.params;

  // 1. check the database first (skipped when the UI asks for a refresh)
  if (req.query.refresh !== 'true') {
    const cached = findUser(username);
    if (cached) return res.json(cached);
  }

  // 2. not in the database (or refresh requested): call GitHub
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const gh = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}`,
      { headers },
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

export default router;
