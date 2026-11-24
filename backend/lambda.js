import serverless from 'serverless-http';
import app from './app.js';

// AWS Lambda entry point: wraps the Express app (used locally via bin/www).
export const handler = serverless(app);
