// node scripts/release-notes.mjs 1.2.0
//
// Prints the GitHub release notes for a version: its CHANGELOG.md section, then
// how to install it. Used by .github/workflows/release.yml.

import fs from 'node:fs';

const version = (process.argv[2] ?? '').replace(/^v/, '');
const lines = fs.readFileSync('CHANGELOG.md', 'utf8').split(/\r?\n/);
const start = lines.findIndex((l) => l.startsWith(`## ${version} `) || l.trim() === `## ${version}`);
let end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
if (end < 0) end = lines.length;
const notes = start < 0 ? '' : lines.slice(start + 1, end).join('\n').trim();
const repo = process.env.GITHUB_REPOSITORY ?? 'luanglorenz234/Excuse-Letter-System';

console.log(`${notes || 'Fixes and improvements.'}

---

**New install:** download the **…_x64-setup.exe** file below and run it. If Windows says "Windows protected your PC", click **More info**, then **Run anyway**.

**Already installed?** The app offers this update by itself: click **Install and restart**.

Found a problem or have an idea? [Open an issue](https://github.com/${repo}/issues).`);
