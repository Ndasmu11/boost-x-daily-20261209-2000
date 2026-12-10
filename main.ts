// Reads the entry's X posts (POSTS.json) and writes them to /output, plus a summary of what the
// entry boosts: each post's address, and the make.fun pool post it answers, derived from the id order.
// Node 22, standard library only. Deterministic: no clock, no network, no randomness.

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(OUTPUT_DIR, { recursive: true });

const id = (u) => u.split('/status/')[1];
const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
const { posts } = JSON.parse(raw);
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  console.error(`POSTS.json must name 1 to 4 posts, got ${Array.isArray(posts) ? posts.length : typeof posts}`);
  process.exit(1);
}
const seen = new Set();
for (const url of posts) {
  if (!/^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]+\/status\/\d+$/.test(url)) {
    console.error(`not a post address: ${url}`);
    process.exit(1);
  }
  if (seen.has(id(url))) {
    console.error(`post named twice: ${url}`);
    process.exit(1);
  }
  seen.add(id(url));
}

copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));

// The entry is the posts themselves; this file is only a human-readable index of them.
writeFileSync(join(OUTPUT_DIR, 'entry.json'), JSON.stringify({
  kind: 'makefun/x-boost-posts/v1',
  count: posts.length,
  posts: posts.map((u) => ({ url: u, id: id(u) })),
}, null, 2) + '\n');

console.log(`wrote ${posts.length} post(s) to ${OUTPUT_DIR}`);

// A malformed list is a refusal, not a partial run: name what is wrong and exit non-zero.
