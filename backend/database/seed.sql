--placeholder for local data

INSERT INTO users (github_id, github_username, display_name, description, contact_email) 
VALUES (1001, 'test_user', 'tester', 'testing database',' test@gmail.com');

INSERT INTO repos (owner_id, github_repo_id, name, description)
VALUES
  (1, 5001, 'demo-repo-portfolio', 'portfolio for repos'),
  (1, 5002, 'demo-profile-cards', 'profiles for group members'),
  (1, 5003, 'demo-favorite-pokemon', 'group project for favorite pokemon');

INSERT INTO repo_settings (repo_id, visibility, role, description, tags)
VALUES
  (1, true, 'Backend developer on a team of 3',
   'A website where students find classmates to study with.',
   ARRAY['Node.js', 'PostgreSQL']),
  (2, true, 'Solo project',
   'An app that helps students see where their money goes.',
   ARRAY['React']),
  (3, false, NULL, NULL, NULL);
