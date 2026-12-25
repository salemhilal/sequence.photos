# Releasing

## The website

Every push to `main` deploys to sequence.photos through Netlify, after
`npm test && npm run build` (`netlify.toml`); a failing test stops the deploy. Pull requests
and branches get preview deploys. Nothing else to do.

## The server

From the repo's root, by the owner (it needs `wrangler login`):

```bash
npm run server:deploy:dev   # the dev environment first
npm run server:deploy       # then production
```

Secrets are set with `wrangler secret put` (see [server/README.md](../server/README.md)), never
in files.

## The Mac app

Run the **Release** workflow (Actions → Release → Run workflow) with the new version (e.g.
`2.0.1`) and, optionally, release notes, or from the command line:

```bash
gh workflow run release.yml -f version=2.0.1
```

It sets the version everywhere (`npm run bump`), commits and tags it (`v` + the version) on
`main`, publishes the GitHub release, then runs the **App Store** workflow: it checks and
tests the app, builds a signed universal `.pkg`, and uploads it to App Store Connect. There, pick
the build (it shows in TestFlight) and submit it for review. Tick _Dry run_ to do the bump and
the tests without pushing, tagging, or uploading.

The App Store workflow also runs when a GitHub release is published by hand (its tag must be
`v` + `package.json`'s version), or on its own from Actions to upload a branch as it is (or, with _validate_
ticked, only to have Apple check the package). The
certificates, provisioning profile, and API key it needs are Actions secrets; its header lists
them.

To get a release ready (patch notes, screenshots, checks), coding agents use the `release-prep`
skill in `.claude/skills/`. Before a release, go through [testing.md](testing.md). If the UI changed, retake the screenshots
(`npm run screenshots`) and upload `docs/app-store/*.png` to the version in App Store Connect.

### By hand

`npm run bump 2.0.1` sets the version locally (`package.json`, `native/Cargo.toml`,
and their lockfiles). `npm run mac:store` builds the `.pkg` locally and, given an App Store
Connect API key, has Apple check it (`UPLOAD=1 npm run mac:store` uploads it); [setup.md](setup.md#building-for-the-app-store-locally-optional)
lists what it needs. It says what's missing.

## The iPhone app

Not yet on the App Store: builds go to TestFlight for internal testers, from `main`. It's a
listing of its own, `io.salem.SequencePhotosMobile` (`ios/`), iPhone only, with its own version
(in `ios/project.yml`) apart from the website's and the Mac app's. `npm run bump` doesn't
change it. The build number is the commit count, so each upload must come from a later commit.

```bash
npm run ios:native:store            # archive a signed .ipa (--upload, or an API key, uploads it too)
npm run ios:screenshots             # retake its App Store screenshots
npm run ios:store-art               # redraw the product page header and search results images
```

The store listing's text, screenshots, and images are in `docs/app-store/iphone/` (`listing.md`
lists them). `scripts/ios-native-store.mjs`'s header lists the environment it reads.
