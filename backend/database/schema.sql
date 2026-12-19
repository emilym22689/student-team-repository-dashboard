CREATE TABLE users (
    id  SERIAL PRIMARY KEY,
    github_id BIGINT UNIQUE NOT NULL,
    github_username TEXT UNIQUE NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    description TEXT, 
    contact_email TEXT,
    --contact_linkedin TEXT,
    tags TEXT[],
    --skills the owner lists on their profile
    avatar_override TEXT,
    --profile picture link set by the owner; NULL = use the GitHub avatar (avatar_url)
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    --timestampz: time zones
);

CREATE TABLE repos (
    id SERIAL PRIMARY KEY,
    --repos id
    owner_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    --links each repo to the repo owners 
    -- on delete cascade: if the user is deleted, the repo is deleted as well
    github_repo_id BIGINT UNIQUE NOT NULL,
    --repo id from github
    name TEXT NOT NULL,
    description TEXT,
    last_updated TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (owner_id, github_repo_id)
);

CREATE TABLE repo_settings (
    repo_id INT PRIMARY KEY REFERENCES repos(id) ON DELETE CASCADE,
    visibility BOOLEAN DEFAULT false,
    display_order INT, 
    role TEXT,
    tags TEXT[],
    description TEXT,
    status TEXT
    --potential things to add: repo link, repo image, repo video, repo demo link, status, repo language, repo commits, etc
)
