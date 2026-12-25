# Sequence

Sequence lays out photos as a book (spreads of facing pages) or a run of frames (slides, an
Instagram carousel), and exports them as a PDF, images, an InDesign file, or an Instagram
post. It's a web app at [sequence.photos](https://sequence.photos/app/), a Mac app on the App
Store, and an iPhone app.

![Photos on the desk, with the book's spreads in the sidebar](docs/screenshot.jpg)

This README is for working on it. What the app does, in detail, is in
[docs/agent-context/](docs/agent-context/).

## Setup

You need Node 24 (`.nvmrc`; anything from 20.19 works). For the Mac app, also Rust and the
Xcode Command Line Tools: [docs/setup.md](docs/setup.md) has the details for a new machine.

```bash
nvm use
npm ci
npm run setup   # the server's packages, and Playwright's browsers for test:e2e
```

## The site

The website: the landing page, the app at `/app/`, and the privacy and support pages, all
in `site/`. The app's code is in `src/`.

```bash
npm run dev       # http://localhost:5175 (the app is at /app/), reloading on changes
npm run build     # type-check, then build to dist/
npm run preview   # serve dist/ at http://localhost:4173
```

Netlify deploys it (`netlify.toml`): every push to `main` goes to sequence.photos, after
`npm test && npm run build`; pull requests get a preview deploy.

Public settings (the domain, the App Store link, the server's address) are in `.env`, which
is committed. Never put a secret there: see [Secrets](#secrets).

## The server

Posting to Instagram goes through a Cloudflare Worker in `server/`, a package of its own.
[server/README.md](server/README.md) describes what it does, its API, and its setup. The
app imports its API types from `server/src/api.ts`.

```bash
npm run server:dev          # a local Worker at http://localhost:8787 (the dev environment)
npm run server:deploy       # deploy to production
npm run server:deploy:dev   # deploy the dev environment
npm run server:metrics      # a usage report from Cloudflare's analytics
```

The local Worker reads its secrets from `server/.dev.vars` (copy `.dev.vars.example`);
the deployed ones are set by the owner with `wrangler secret put`. Settings → Advanced in
the app switches between the production, dev, and local servers.

## The Mac app

A native app in `native/`, in Rust with [GPUI](https://gpui.rs): the website's features, with a
menu bar and `.photo-sequence` files as documents. [native/README.md](native/README.md) says
how it's laid out and how it keeps up with the website's code.

```bash
npm run mac:dev     # run it (the first build takes a few minutes)
npm run mac:check   # format, lints, and tests
npm run mac:build   # Sequence.app, sandboxed as on the App Store: native/target/release/
npm run mac:store   # a signed, universal .pkg for App Store Connect
```

`mac:store` needs certificates and a provisioning profile, and says what's missing; usually the
Release workflow does it instead: see [docs/releasing.md](docs/releasing.md).

## The iPhone app

A native SwiftUI app in `ios/` (see `ios/README.md`): sequences of frames only (no books),
the frames grid, a frame's editor with the desk in a drawer below it, crop (with the pin), a
preview, and export as images or to Instagram. Projects are kept in the app (a list of them),
in the same JSON the web and Mac apps save; `shared/fixtures/` holds projects both apps'
tests read. It's `io.salem.SequencePhotosMobile`, iPhone only, portrait, iOS 17 and later.

```bash
cd ios && xcodegen generate && open Sequence.xcodeproj
```

## Testing

```bash
npm test              # unit tests (vitest); test:watch re-runs them on save
npm run test:e2e      # interaction tests in Chromium and WebKit (Playwright)
npm run mac:check     # the Mac app's formatting, lints, and tests
npm run server:test   # the server's tests
npm run check         # before a commit: secrets, formatting, lint, types, unit tests
```

CI (`.github/workflows/`) runs the checks, the build, and the e2e tests on every pull request,
and `mac:check` on a Mac when a change touches the Mac app. Before a release, go
through [docs/testing.md](docs/testing.md): what's automated and what to check by hand.

## Secrets

Secrets live only in files whose names are git-ignored everywhere in the repo:
`.env.local` (or `.env.*.local`) and the server's `.dev.vars`. Committed `.env` files hold
public `VITE_` values only, since they ship in the website and the Mac app. Vite reads
`.env.local` as well and ships its `VITE_` values, so no secret there starts with `VITE_`.
`scripts/check-env.mjs` checks that in `npm run check` and CI.

## Directories

| Directory  | What's in it                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------- |
| `src/`     | The website's app: React and TypeScript, with its unit tests beside each file                     |
| `site/`    | The website's pages (landing, app, privacy, support), the landing page's code, and public files   |
| `server/`  | The Cloudflare Worker for Instagram posting, with its own package and tests                       |
| `native/`  | The Mac app: Rust and GPUI, with its tests, bundle, and build scripts                             |
| `ios/`     | The iPhone app: SwiftUI                                                                           |
| `shared/`  | Projects and golden files the apps' tests share                                                   |
| `e2e/`     | Playwright interaction tests                                                                      |
| `scripts/` | Version bump, icons, screenshots, checks, and the iPhone app's store build                        |
| `assets/`  | Source art: the app icon's drawings (`npm run icons` makes the rest), and the screenshots' photos |
| `docs/`    | Setup, testing, releasing, design proposals, and context for coding agents                        |
| `.github/` | CI, the Mac app test, and the release and App Store workflows                                     |
