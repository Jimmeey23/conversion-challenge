// Vercel entry point: the same Express app, run as a serverless function.
// Files under public/ are served by Vercel directly, before this is reached.
export { default } from '../src/app.js';
