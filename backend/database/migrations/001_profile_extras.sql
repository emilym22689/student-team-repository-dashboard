-- Adds the columns needed to save profile edits (skills + custom picture).
-- For databases created before this change; a fresh database already gets
-- them from schema.sql. Safe to run more than once.
--
--   psql "$DATABASE_URL" -f backend/database/migrations/001_profile_extras.sql

ALTER TABLE users ADD COLUMN IF NOT EXISTS tags TEXT[];
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_override TEXT;
ALTER TABLE repo_settings ADD COLUMN IF NOT EXISTS tags TEXT[];
