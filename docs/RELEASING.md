# Releasing a new version

Co-workers download the app from the repo's **Releases** page:
https://github.com/luanglorenz234/Excuse-Letter-System/releases/latest

Once installed, the app checks for a newer release at start and every 6 hours,
and shows "Version X is ready" with **Install and restart**.

## Version numbers

Versions follow [semantic versioning](https://semver.org), MAJOR.MINOR.PATCH:

| Bump | Example | When |
| --- | --- | --- |
| `patch` | 1.1.0 → 1.1.1 | Bug fixes, small wording or layout tweaks |
| `minor` | 1.1.0 → 1.2.0 | New features; nothing people use goes away |
| `major` | 1.1.0 → 2.0.0 | Changes how people use the app, or the server change needs everyone on the new app |

A version only ever goes up, and each one is used once: installed apps ignore
a release that isn't higher than theirs.

## Each release

1. As you work, write each change under **## Unreleased** in `CHANGELOG.md`
   (Added / Changed / Fixed). Commit it with the change.
2. When it's time to hand it out, make sure `main` is committed and the tests pass, then:

   ```powershell
   npm run release -- patch
   ```

   (or `minor`, `major`, or an exact version like `1.4.0`). This works out the
   next version, sets it in `package.json`, `src-tauri/tauri.conf.json` and
   `src-tauri/Cargo.toml`, moves the Unreleased notes under the new version in
   `CHANGELOG.md`, commits, and tags it. It refuses if there are no notes.
3. Push the commit and the tag, using the version it printed:

   ```powershell
   git push origin main v1.1.1
   ```

4. Watch **Actions → Release Windows App**. In about 15 minutes the release is
   on the Releases page with the installer and `latest.json`; its notes are that
   version's section of `CHANGELOG.md`.

If the build fails before anything is published, fix it, delete the tag
(`git tag -d v1.1.1` and `git push origin :refs/tags/v1.1.1`), and tag the
fixed commit with the same version. Once a release is published and people may
have installed it, never reuse its number: release the next patch instead.

## The signing key (once, and keep it safe)

The updater installs only files signed with the release key. Its public half is
in `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`); the private half is
`C:\Users\admin\.tauri\apg-excuse-letters.key` on the PC that made it, and in
the repo's GitHub secrets:

- `TAURI_SIGNING_PRIVATE_KEY`: the contents of that `.key` file
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: leave unset (the key has no password)

Back the `.key` file up somewhere private. **If it is lost, installed apps can
never update again**: everyone would have to reinstall by hand from a build
with a new key. Never commit it.

## What co-workers see

- The installer isn't code-signed, so Windows says "Windows protected your PC".
  They click **More info → Run anyway**. Updates through the app don't ask again.
- Feedback goes in the repo's **Issues** tab.
