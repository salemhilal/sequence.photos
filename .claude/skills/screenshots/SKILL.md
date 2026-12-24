---
name: screenshots
description: Retake Sequence's screenshots (App Store, README, landing page) from the current UI with the six photos kept for them. Use when the UI has changed before a release, or when asked to update, retake, or add screenshots.
---

# Screenshots

`npm run screenshots` (`scripts/screenshots.mjs`; its header says how, and what it needs) runs
the Mac app itself on a made-up project and captures its window, in the dark theme. The project is "City Walks": the six photos in `assets/screenshots/`, three on the
desk and three in a four-page book; the last shot makes it a 4:5 Instagram carousel. It
writes:

| File                                            | Use                                                                      |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| `docs/app-store/1-desk.png` … `6-instagram.png` | App Store Connect (2880 × 1800, Mac 16:10)                               |
| `docs/screenshot.jpg`                           | The README (the desk)                                                    |
| `site/landing/landing-*.jpg`                    | The landing page's four: desk, spreads, preview, Instagram (2000 × 1250) |

## Steps

1. Tell the user it's about to run: windows come to the front for half a minute, and a key or
   click then would change a shot. Then `npm run screenshots` (`-- --out <folder>` to look
   first, writing nothing in the repository). `--only desk,preview` retakes some (matched against the
   names: desk, spread, preview, quick, export, instagram).
2. Look at every PNG (downscale with `sips -Z 1440` to a scratch folder first) before
   committing: nothing cut off, no warnings or empty states that weren't meant, the traffic
   lights in color (the window was in front), the title without "Edited", text legible.
3. To show something else, change the script's project or what the app opens with (the
   variables in `native/mac/src/debug.rs`) rather than editing images.
4. If a shot was added, removed, or reordered: the landing page's `<img>`s and captions in
   `site/index.html` match the four `landing-*` files; App Store Connect takes up to 10.
5. Commit the images with the script change (if any).

## Rules

- Only the photos in `assets/screenshots/`. To change them, the user gives new ones: keep
  them large (about 3,600 px on the long side, JPEG quality 90, never enlarged), and update
  `PHOTOS` and the layout in the script. Never other photos, the user's other files, or the
  Mac app's real data.
- The script gives the app a throwaway home folder and no network; it never touches the real
  app's data.
- App Store screenshots must show the app as it ships: don't stage features that aren't in
  the build.
