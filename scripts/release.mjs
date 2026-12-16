// npm run release -- patch     1.1.0 → 1.1.1   bug fixes
// npm run release -- minor     1.1.0 → 1.2.0   new features
// npm run release -- major     1.1.0 → 2.0.0   big changes
// npm run release -- 1.4.2     an exact version, higher than the current one
//
// Sets the version everywhere it is written, turns CHANGELOG.md's Unreleased
// section into this version's notes, commits it and tags it. Pushing the tag
// (git push origin main vX.Y.Z) starts .github/workflows/release.yml.
// See docs/RELEASING.md.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/** The next version for a bump keyword or an exact version, or an error message. */
export function nextVersion(current, wanted) {
  const cur = SEMVER.exec(current);
  if (!cur) return { error: `The current version "${current}" isn't MAJOR.MINOR.PATCH.` };
  const [major, minor, patch] = cur.slice(1).map(Number);
  if (wanted === 'patch') return { version: `${major}.${minor}.${patch + 1}` };
  if (wanted === 'minor') return { version: `${major}.${minor + 1}.0` };
  if (wanted === 'major') return { version: `${major + 1}.0.0` };
  const exact = SEMVER.exec(String(wanted ?? '').replace(/^v/, ''));
  if (!exact) return { error: 'Usage: npm run release -- patch | minor | major | X.Y.Z' };
  const next = exact.slice(1).map(Number);
  const newer = next[0] - major || next[1] - minor || next[2] - patch;
  if (newer <= 0) return { error: `${exact[0]} isn't newer than ${current}. Installed apps only update to a higher version.` };
  return { version: exact[0] };
}

/**
 * CHANGELOG.md with its Unreleased notes moved under "## version - date", and a
 * fresh empty Unreleased above them. Null when there are no notes to release.
 */
export function releaseChangelog(text, version, date) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^## Unreleased\s*$/i.test(l));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
  if (end < 0) end = lines.length;
  const notes = lines.slice(start + 1, end).join(nl).trim();
  if (!notes) return null;
  return [...lines.slice(0, start), '## Unreleased', '', `## ${version} - ${date}`, '', notes, '', ...lines.slice(end)].join(nl);
}

function main() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const fail = (msg) => {
    console.error(msg);
    process.exit(1);
  };

  const current = JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json', 'utf8')).version;
  const { version, error } = nextVersion(current, process.argv[2]);
  if (error) fail(error);

  if (git('status', '--porcelain', '--untracked-files=no')) fail('Commit or stash your changes first: the release commit should hold only the version and its notes.');

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const changelog = releaseChangelog(fs.readFileSync('CHANGELOG.md', 'utf8'), version, today);
  if (!changelog) fail('CHANGELOG.md has nothing under "## Unreleased". Write what changed there first: it becomes the release notes.');

  const edit = (path, change) => {
    const before = fs.readFileSync(path, 'utf8');
    const after = change(before);
    if (after === before) throw new Error(`No version found in ${path}`);
    fs.writeFileSync(path, after);
  };
  const jsonVersion = (s) => s.replace(/("version":\s*")[^"]+(")/, `$1${version}$2`);
  edit('package.json', jsonVersion);
  edit('src-tauri/tauri.conf.json', jsonVersion);
  edit('src-tauri/Cargo.toml', (s) => s.replace(/^version = "[^"]+"/m, `version = "${version}"`));
  // package-lock.json repeats the version at the top and for the root package.
  edit('package-lock.json', (s) => s.replace(/("version":\s*")[^"]+(")/, `$1${version}$2`).replace(/("packages":\s*\{\s*"":\s*\{[^}]*?"version":\s*")[^"]+(")/, `$1${version}$2`));
  fs.writeFileSync('CHANGELOG.md', changelog);

  git('add', 'package.json', 'package-lock.json', 'src-tauri/tauri.conf.json', 'src-tauri/Cargo.toml', 'CHANGELOG.md');
  git('commit', '-m', `Release v${version}`);
  git('tag', `v${version}`);
  console.log(`${current} → ${version}, tagged v${version}. Publish it with:\n  git push origin main v${version}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main();
