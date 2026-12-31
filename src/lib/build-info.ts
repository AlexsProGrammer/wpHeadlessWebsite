// Facts about the current build, read once at build time.
import { execFileSync } from 'node:child_process';

// Commit variables of GitHub Actions, Vercel, Netlify, Cloudflare Pages and GitLab.
const HOST_COMMIT_VARS = ['GITHUB_SHA', 'VERCEL_GIT_COMMIT_SHA', 'COMMIT_REF', 'CF_PAGES_COMMIT_SHA', 'CI_COMMIT_SHA'];

function readCommit(): string | null {
  let sha = HOST_COMMIT_VARS.map((name) => process.env[name]).find(Boolean);
  if (!sha) {
    try {
      sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return null; // no git, or not a checkout
    }
  }
  return /^[0-9a-f]{7,40}$/i.test(sha) ? sha.slice(0, 7) : null;
}

export const buildDate = new Date().toISOString().slice(0, 10);
export const commitHash = readCommit();
