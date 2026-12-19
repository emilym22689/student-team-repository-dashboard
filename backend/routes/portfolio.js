import express from 'express';
import { isOwner } from '../auth.js';
import { saveProfileExtras, saveRepoSettings } from '../db/index.js';

// Owner-only writes: the signed-in GitHub user can only edit their own
// profile and their own repos. Reads stay in routes/github.js.
const router = express.Router();

const STATUSES = ['Completed', 'In progress'];
const MAX_TEXT = 2000;
const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 30;

const isText = (v, max = MAX_TEXT) => typeof v === 'string' && v.length <= max;
const isTags = (v) =>
  Array.isArray(v) &&
  v.length <= MAX_TAGS &&
  v.every((t) => typeof t === 'string' && t.length > 0 && t.length <= MAX_TAG_LENGTH);
const isHttpUrl = (v) => {
  try {
    return ['http:', 'https:'].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

// Each field has a check and an optional cleanup. Anything not listed here
// is ignored, so a request can never write other columns.
const PROFILE_FIELDS = {
  description: { valid: isText },
  contact: { valid: (v) => isText(v, 255) },
  tags: { valid: isTags },
  // empty = "use my GitHub picture"; stored as NULL
  avatarUrl: {
    valid: (v) => v === '' || (isText(v, 500) && isHttpUrl(v)),
    clean: (v) => v || null,
  },
};
const REPO_FIELDS = {
  role: { valid: isText },
  description: { valid: isText },
  status: { valid: (v) => v === '' || STATUSES.includes(v) },
  visibility: { valid: (v) => typeof v === 'boolean' },
  tags: { valid: isTags },
};

// Returns the cleaned fields, or null if any supplied field is invalid.
function pick(body, spec) {
  const out = {};
  for (const [key, { valid, clean }] of Object.entries(spec)) {
    if (!(key in (body ?? {}))) continue;
    if (!valid(body[key])) return null;
    out[key] = clean ? clean(body[key]) : body[key];
  }
  return out;
}

function requireOwner(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in to edit' });
  const login = req.params.username ?? req.params.owner;
  if (!isOwner(req, login)) {
    return res.status(403).json({ error: 'You can only edit your own portfolio' });
  }
  next();
}

/* PUT /api/portfolio/users/:username  { description, contact, tags, avatarUrl } */
router.put('/users/:username', requireOwner, async (req, res) => {
  const fields = pick(req.body, PROFILE_FIELDS);
  if (!fields) return res.status(400).json({ error: 'Invalid profile data' });
  try {
    const found = await saveProfileExtras(req.params.username, fields);
    if (!found) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true });
  } catch (err) {
    console.error('profile save failed:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

/* PUT /api/portfolio/repos/:owner/:repo  { role, description, status, visibility, tags }
   Any subset of the fields may be sent (the visibility checkbox sends only that one). */
router.put('/repos/:owner/:repo', requireOwner, async (req, res) => {
  const fields = pick(req.body, REPO_FIELDS);
  if (!fields) return res.status(400).json({ error: 'Invalid repo data' });
  try {
    const found = await saveRepoSettings(req.params.owner, req.params.repo, fields);
    if (!found) return res.status(404).json({ error: 'Repo not found' });
    res.json({ ok: true });
  } catch (err) {
    console.error('repo save failed:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
