# Releasing a new version

Co-workers download the app from the repo's **Releases** page:
https://github.com/luanglorenz234/Excuse-Letter-System/releases/latest

Once installed, the app checks for a newer release at start and every 6 hours,
and shows "Version X is ready" with **Install and restart**.

## Each release

1. Make sure `main` is committed and the tests pass.
2. Pick the new version (1.0.0 → 1.0.1 for fixes, 1.1.0 for new features) and run:

   ```powershell
   npm run release -- 1.1.0
   ```

   This sets the version in `package.json`, `src-tauri/tauri.conf.json` and
   `src-tauri/Cargo.toml`, commits it and tags it `v1.1.0`.
3. Push the commit and the tag:

   ```powershell
   git push origin main v1.1.0
   ```

4. Watch **Actions → Release Windows App**. In about 15 minutes the release is
   on the Releases page with the installer and `latest.json`.

If the build fails, fix it, delete the tag (`git tag -d v1.1.0` and
`git push origin :refs/tags/v1.1.0`), and release the same version again.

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
