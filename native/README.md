# The Mac app

Sequence for the Mac, in Rust with [GPUI](https://gpui.rs). It does what the website does,
as a Mac app: projects are documents, there's a menu bar, and it runs in the App Sandbox. It
replaced a web view around the website's code (Tauri) after version 1.1.

```bash
npm run mac:dev     # run a debug build, unsandboxed
npm run mac:check   # format, lints, and tests
npm run mac:build   # Sequence.app, sandboxed and ad-hoc signed: native/target/release/
npm run mac:store   # a signed, universal .pkg for App Store Connect (scripts/app-store.sh says what it needs)
```

A debug build can open on a given view, by environment variables: see `mac/src/debug.rs`.

## Layout

- `core/` (`sequence-core`): the project model, migrations, geometry, undo, the render plan,
  and the files exports write. It draws no window and calls no platform: decoding images,
  files, and the network come in from outside. It builds for `wasm32-unknown-unknown`, so the
  website could run it one day.
- `mac/` (`sequence-mac`, the binary `Sequence`): the app. `workspace/` holds the state and the
  pointer's gestures, `views/` draws, `commands.rs` has the menus and shortcuts, `library.rs`
  the open project's files, `photo_cache.rs` the photos decoded for drawing, and `imageio.rs`
  reads and draws images with macOS's own frameworks.
- `mac/bundle/`: `Info.plist`, the sandbox's entitlements, and the icons (`npm run icons`).
- `scripts/`: `bundle.sh` builds and signs the app; `app-store.sh` packages it.

## Keeping up with the website

`core` is a port of the TypeScript in `src/`, checked against golden files in
`shared/goldens/`: `src/goldens.test.ts` writes what the TypeScript makes of a set of inputs,
and `core/tests/goldens.rs` must make the same. A change to the model, geometry, render plan,
InDesign, or Instagram logic is made in both; after changing the TypeScript, rewrite the files
with `UPDATE_GOLDENS=1 npx vitest run src/goldens.test.ts`, and the Rust tests show what's left.

The look follows the website's too: `mac/src/theme.rs` has the tokens in `src/styles.css`.

## Where it keeps things

The open project's working copy, the settings, and the Instagram connection are in
`Library/Application Support/Sequence`, in the app's container when it's sandboxed. Local
builds have an identifier of their own (`io.salem.PhotobookSequencer.gpui`), so they never
touch the App Store app's (`io.salem.PhotobookSequencer`).

GPUI comes through `gpui-kit`, pinned to an exact version: its API changes between releases,
so updating it is its own change.
