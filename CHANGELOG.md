# Changelog

What changed in each release of APG Excuse Letters, newest first. Versions follow
[semantic versioning](https://semver.org): MAJOR.MINOR.PATCH.

- **Patch** (1.1.0 → 1.1.1): bug fixes and small wording or layout tweaks.
- **Minor** (1.1.0 → 1.2.0): new features, nothing people already use goes away.
- **Major** (1.x → 2.0.0): changes how people use the app, or needs everyone to update at once.

Write each change under **Unreleased** as you make it. `npm run release` turns
that section into the new version, and it becomes the release notes on GitHub.

## Unreleased

## 1.1.0 - 2026-12-09

### Added
- The app updates itself: when a new version is out, a bar offers **Install and restart**.
- Releases are published on GitHub, so co-workers can download the installer there.
- **View full size** opens the letter preview at its real size.
- **Download PDF** beside Print for approved letters.
- HR's review: **Next waiting letter** after each decision, and a **Bigger letter** toggle.

### Changed
- The form shows every problem under its own field and scrolls to the first one.
- The form explains the reason's length and how far back a date can go.
- Letter codes are remembered on a PC only when you tick **Remember this letter on this PC**.
- HR is asked to confirm before approving or declining a letter.
- The queue's Reference column shows the letter code until a letter is approved.
- Hand-signed letters leave every signature space empty, HR's included.
- HR's list loads faster: it no longer downloads every letter's photo.

### Fixed
- The server uses Manila time for "today" and for the reference number's year.
- An approved letter no longer loses its HR signature after HR's list refreshes.
- A background refresh no longer undoes HR's decision on screen.
- The letter screen always shows the letter's current status.

## 1.0.0

- First version: the absence form with no account, digital or hand signatures,
  HR's queue, review, comments and approval, the calendar, and the CSV export.
