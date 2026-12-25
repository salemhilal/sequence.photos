// Takes the app's screenshots (npm run screenshots): the App Store's, the README's, and the
// landing page's, of the Mac app itself, with the six photos in assets/screenshots/.
//
// It builds the Mac app (a debug build, which can be told what to open with: see
// native/mac/src/debug.rs), and for each shot runs it on a made-up project in a home folder
// of its own, and captures its window. It never touches the app's real data, or the mouse.
// Writes:
//   docs/app-store/1-desk.png … 6-instagram.png   2880 × 1800, for App Store Connect
//   docs/screenshot.jpg                        the desk, for the README
//   site/landing/landing-*.jpg                 2000 × 1250, the landing page's four
// It needs a Mac with a Retina screen at least 1440 × 932 pt, and Screen Recording allowed
// for the terminal (System Settings → Privacy & Security). Leave the Mac alone for the half
// minute it runs: the windows come to the front, where a key or click would change a shot,
// and one behind another app's has gray traffic lights. `--only desk,preview` takes some
// of them; `--out <folder>` writes only the PNGs, there, to look at first.

import { chromium } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const APP = resolve('native/target/debug/Sequence');
/** The window's size, in points: 2880 × 1800 on a Retina screen. */
const [W, H] = [1440, 900];
/** The photos, assets/screenshots/<name>.jpg: large, so none is shown bigger than it is. */
const PHOTOS = ['lily', 'taxi', 'dancers', 'hand', 'reflections', 'window'];

/** The shots, in the App Store's order: what the app opens with, and the landing page's name for it. */
const SHOTS = [
  { name: '1-desk', env: { SEQUENCE_SELECT: 'reflections' }, landing: 'landing-desk' },
  { name: '2-spread-editor', env: { SEQUENCE_OPEN_EDITOR: '1' }, landing: 'landing-spreads' },
  { name: '3-preview', env: { SEQUENCE_OPEN_PREVIEW: '1' }, landing: 'landing-preview' },
  { name: '4-quick-look', env: { SEQUENCE_OPEN_QUICK_LOOK: 'reflections,window,hand' } },
  { name: '5-export', env: { SEQUENCE_OPEN_EXPORT: 'pdf', SEQUENCE_EXPORT_PAGE: '1' } },
  { name: '6-instagram', env: { SEQUENCE_OPEN_EXPORT: 'instagram' }, carousel: true, landing: 'landing-instagram' },
];
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const only = arg('--only')?.split(',');
const wanted = SHOTS.filter(({ name }) => !only || only.some((o) => name.includes(o)));
const out = arg('--out') ?? 'docs/app-store';

const sips = (...args) => execFileSync('sips', args, { encoding: 'utf8' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const work = mkdtempSync(join(tmpdir(), 'sequence-shots-'));

/** Each photo's size, from its file. */
const photos = Object.fromEntries(
  PHOTOS.map((id) => {
    const info = sips('-g', 'pixelWidth', '-g', 'pixelHeight', `assets/screenshots/${id}.jpg`);
    const [pxW, pxH] = [/pixelWidth: (\d+)/, /pixelHeight: (\d+)/].map((r) => Number(r.exec(info)[1]));
    return [id, { id, name: `${id}.jpg`, pxW, pxH }];
  }),
);

let nextZ = 1;
/** A photo centered in a box, as large as fits. */
function fitted(id, box) {
  const { pxW, pxH } = photos[id];
  const k = Math.min(box.w / pxW, box.h / pxH);
  const [w, h] = [pxW * k, pxH * k];
  return { photoId: id, x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h, z: nextZ++ };
}

/** The project: "City Walks", a four-page book with three photos in it and three on the desk. */
function book() {
  // Inside a half-inch margin on each 10 × 8 in page (a spread's x = 0 is its gutter).
  const left = { x: -9.5, y: 0.5, w: 9, h: 7 };
  const right = { ...left, x: 0.5 };
  // A loose row, like prints dealt out on a table: 1400 px at 48 to the inch, as the app has them.
  const pile = ['hand', 'reflections', 'window'].map((id, i) => {
    const long = 1400 / 48;
    const p = fitted(id, { x: 0, y: 0, w: long, h: long });
    return { ...p, x: i * p.w * 1.25, y: [0.06, 0, 0.1][i] * p.h };
  });
  return project({ w: 10, h: 8, unit: 'in', pxPerUnit: 300 }, 0.5, pile, {
    kind: 'spreads',
    firstSpread: { kind: 'first', id: 's1', items: [fitted('lily', right)] },
    spreads: [{ kind: 'middle', id: 's2', items: [fitted('taxi', left), fitted('dancers', right)] }],
    lastSpread: { kind: 'last', id: 's3', items: [] },
  });
}

/** The same photos as a 4:5 carousel, one to a frame. */
function carousel() {
  const box = { x: 80, y: 80, w: 1080 - 160, h: 1350 - 160 };
  return project({ w: 1080, h: 1350, unit: 'px', pxPerUnit: 1 }, 80, [], {
    kind: 'frames',
    frames: ['lily', 'taxi', 'dancers'].map((id, i) => ({ kind: 'frame', id: `f${i}`, items: [fitted(id, box)] })),
  });
}

function project(page, inset, pile, layout) {
  return {
    schemaVersion: 7,
    photos,
    pile,
    page,
    layout,
    settings: {
      centerV: true,
      centerH: true,
      keepRelative: true,
      borders: [{ id: 'margin', kind: 'even', inset }],
      lines: [],
      dropBorder: 'margin',
    },
    nextZ: 100,
  };
}

/** A home folder for the app, with a project in its library, saved as "City Walks". */
function home(name, saved) {
  const dir = join(work, name);
  const app = join(dir, 'Library/Application Support/Sequence');
  for (const sub of ['images', 'thumbs']) mkdirSync(join(app, 'Current', sub), { recursive: true });
  for (const id of PHOTOS) {
    copyFileSync(`assets/screenshots/${id}.jpg`, join(app, 'Current/images', id));
    copyFileSync(join(work, `${id}.jpg`), join(app, 'Current/thumbs', `${id}.jpg`));
  }
  const write = (file, value) => writeFileSync(join(app, file), JSON.stringify(value));
  write('Current/project.json', saved);
  write('prefs.json', { theme: 'dark', tourSeen: true, document: '/Users/me/Documents/City Walks.photo-sequence' });
  // Connected as the owner's account, for the preview's name. A stand-in: its token is
  // nothing, and its server is nowhere, so nothing it could send would reach anyone.
  write('instagram.json', {
    token: 'screenshot',
    expiresAt: 4102444800,
    refreshedAt: Math.floor(Date.now() / 1000),
    userId: '1',
    username: 'salemsphotos',
    enrollment: `${Buffer.from('v1\nENROLL\n1\n4102444800').toString('base64url')}.screenshot`,
    server: 'http://127.0.0.1:9',
  });
  return dir;
}

// Prints the number of a process's window, for screencapture.
const WINDOW_OF = `
import CoreGraphics
import Foundation
let pid = Int32(CommandLine.arguments[1])!
let all = CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
for w in all where (w[kCGWindowOwnerPID as String] as? Int32) == pid { print(w[kCGWindowNumber as String]!) }
`;

/** The app's window, run with `env` on the project in `dir`, as a PNG at `file`. */
async function capture(dir, env, file) {
  const app = spawn(APP, {
    // No proxy there, so nothing it asks of the network gets out.
    env: { ...process.env, HOME: dir, HTTPS_PROXY: 'http://127.0.0.1:9', SEQUENCE_WINDOW: `${W}x${H}`, ...env },
    stdio: 'ignore',
  });
  try {
    let id = '';
    for (let i = 0; i < 50 && !id; i++) {
      await sleep(200);
      id = execFileSync(join(work, 'window-of'), [String(app.pid)], { encoding: 'utf8' }).split('\n')[0];
    }
    if (!id) throw new Error('The app’s window didn’t open.');
    // Its photos decode in the background, and views fade in.
    await sleep(2500);
    execFileSync('screencapture', ['-x', '-o', '-l', id, file]);
  } finally {
    app.kill();
  }
}

let browser;
try {
  console.log('Building the Mac app…');
  execFileSync('cargo', ['build', '--manifest-path', 'native/Cargo.toml', '-p', 'sequence-mac'], { stdio: 'inherit' });
  writeFileSync(join(work, 'window-of.swift'), WINDOW_OF);
  execFileSync('swiftc', ['-O', join(work, 'window-of.swift'), '-o', join(work, 'window-of')]);
  // The photos' display copies, as adding them makes.
  for (const id of PHOTOS)
    sips('-Z', '1400', '-s', 'formatOptions', '85', `assets/screenshots/${id}.jpg`, '--out', join(work, `${id}.jpg`));
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 2 * W, height: 2 * H } });
  mkdirSync(out, { recursive: true });

  for (const { name, env, carousel: frames } of wanted) {
    const raw = join(work, `${name}.png`);
    await capture(home(name, frames ? carousel() : book()), env, raw);
    const info = sips('-g', 'pixelWidth', '-g', 'pixelHeight', raw);
    if (!info.includes(`pixelWidth: ${2 * W}`) || !info.includes(`pixelHeight: ${2 * H}`))
      throw new Error(`The window came out the wrong size (is the screen large enough, and Retina?):\n${info}`);
    // The window's rounded corners, filled in: the App Store takes no transparency.
    await page.setContent(
      `<body style="margin:0;background:#1c1c1c"><img style="display:block" src="data:image/png;base64,${readFileSync(raw).toString('base64')}">`,
    );
    await page.locator('img').evaluate((img) => img.decode());
    await page.screenshot({ path: join(out, `${name}.png`) });
    console.log('saved', join(out, `${name}.png`));
  }

  // The README's and the landing page's copies.
  if (!arg('--out')) {
    const jpeg = (from, to, quality, ...more) =>
      sips('-s', 'format', 'jpeg', '-s', 'formatOptions', quality, ...more, from, '--out', to);
    for (const { name, landing } of wanted) {
      const png = join(out, `${name}.png`);
      if (name === '1-desk') jpeg(png, 'docs/screenshot.jpg', '85');
      if (landing) jpeg(png, `site/landing/${landing}.jpg`, '82', '-Z', '2000');
    }
  }
} finally {
  await browser?.close();
  rmSync(work, { recursive: true, force: true });
}
