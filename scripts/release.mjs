// npm run release -- 1.1.0
//
// Sets the app's version everywhere it is written, commits it and tags it
// v1.1.0. Pushing the tag (git push origin main v1.1.0) starts
// .github/workflows/release.yml. See docs/RELEASING.md.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const version = process.argv[2]?.replace(/^v/, '');
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Usage: npm run release -- 1.1.0');
  process.exit(1);
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (git('status', '--porcelain', '--untracked-files=no')) {
  console.error('Commit or stash your changes first: the release commit should hold only the version.');
  process.exit(1);
}

function edit(path, change) {
  const before = fs.readFileSync(path, 'utf8');
  const after = change(before);
  if (after === before) throw new Error(`No version found in ${path}`);
  fs.writeFileSync(path, after);
}

const jsonVersion = (s) => s.replace(/("version":\s*")[^"]+(")/, `$1${version}$2`);
edit('package.json', jsonVersion);
edit('src-tauri/tauri.conf.json', jsonVersion);
edit('src-tauri/Cargo.toml', (s) => s.replace(/^version = "[^"]+"/m, `version = "${version}"`));
// package-lock.json repeats the version at the top and for the root package.
edit('package-lock.json', (s) => s.replace(/("version":\s*")[^"]+(")/, `$1${version}$2`).replace(/("packages":\s*\{\s*"":\s*\{[^}]*?"version":\s*")[^"]+(")/, `$1${version}$2`));

git('add', 'package.json', 'package-lock.json', 'src-tauri/tauri.conf.json', 'src-tauri/Cargo.toml');
git('commit', '-m', `Release v${version}`);
git('tag', `v${version}`);
console.log(`Tagged v${version}. Publish it with:\n  git push origin main v${version}`);
