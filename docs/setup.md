# Setting up a new machine

Most of the work happens elsewhere: Netlify builds and deploys the website, and GitHub
Actions tests the Mac app and uploads it to the App Store. A new machine only needs enough
to run the site and the app locally.

## The website

You need Git and Node 24 (the version in `.nvmrc`; anything from 20.19 works).

```bash
git clone git@github.com:salemhilal/sequence.photos.git
cd sequence.photos
nvm install      # or: brew install node@24
npm ci
npm run setup    # the server's packages, and the browsers for npm run test:e2e
npm run dev      # → http://localhost:5175 (the landing page; the app is at /app/)
npm test
```

That's all the website needs. The site's domain and App Store link are set in `.env`, which
is checked in.

## The Mac app

On a Mac (macOS 14 or later), you also need:

1. **The Xcode Command Line Tools**, for the compiler and code signing:
   ```bash
   xcode-select --install
   ```
2. **Rust**, from [rustup.rs](https://rustup.rs) (1.90 or later):
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```
   The installer adds `~/.cargo/bin` to your shell's `PATH`; open a new terminal after it
   finishes (`cargo --version` should work). If `npm run mac:dev` says it can't find `cargo`,
   add this to `~/.zshrc`:
   ```bash
   export PATH="$HOME/.cargo/bin:$PATH"
   ```

Then:

```bash
npm run mac:dev    # run it (the first build takes a few minutes)
npm run mac:check  # its format, lints, and tests
npm run mac:build  # a local build → native/target/release/Sequence.app
```

Local builds are ad-hoc signed and sandboxed like the App Store's, so they need no Apple
account or certificates.

## Releasing

Nothing to set up: releases come from GitHub. See [releasing.md](releasing.md).

## Building for the App Store locally (optional)

Only needed to upload without GitHub, with `UPLOAD=1 npm run mac:store`. It needs:

- **Full Xcode** (from the App Store), for the upload tool. The Command Line Tools aren't
  enough.
- **Rust's Intel and Apple silicon targets**: `rustup target add aarch64-apple-darwin x86_64-apple-darwin`.
- **The Apple Distribution and Mac Installer Distribution certificates** in your keychain.
  Get them from Xcode → Settings → Accounts → Manage Certificates.
- **The app's Mac App Store provisioning profile**, downloaded from developer.apple.com →
  Profiles, saved as `native/mac/bundle/embedded.provisionprofile`. It's kept out of Git.
- **An App Store Connect API key**, to upload as well as build: set
  `APP_STORE_API_KEY_ID`, `APP_STORE_API_ISSUER`, and `APP_STORE_API_KEY_PATH`. Without
  one, it builds the `.pkg` for you to upload with Transporter.

The script says what's missing.
