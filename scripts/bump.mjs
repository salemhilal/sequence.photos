// Sets the app's version everywhere it's recorded (npm run bump 0.1.2): package.json and
// package-lock.json, and the Mac app's native/Cargo.toml and Cargo.lock.
// It doesn't commit or tag. The Release workflow runs it, then commits, tags, and ships
// the version (see .github/workflows/release.yml).

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const version = process.argv[2]?.replace(/^v/, '');
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Usage: npm run bump <version>, e.g. npm run bump 0.1.2');
  process.exit(1);
}
const current = JSON.parse(readFileSync('package.json', 'utf8')).version;

/** `text`, a file's, with exactly one match of `pattern` replaced; fails (changing nothing) otherwise. */
function replaceOnce(file, text, pattern, replacement) {
  const matches = text.match(new RegExp(pattern.source, `${pattern.flags}g`)) ?? [];
  if (matches.length !== 1) {
    console.error(`Expected one version in ${file}, found ${matches.length}. Nothing was changed.`);
    process.exit(1);
  }
  return [file, text.replace(pattern, replacement)];
}

// Every change is worked out before any is written, so a surprise changes nothing.
const toml = replaceOnce(
  'native/Cargo.toml',
  readFileSync('native/Cargo.toml', 'utf8'),
  /^(\[workspace\.package\]\nversion = )"[^"]+"/m,
  `$1"${version}"`,
);
// Both crates take the workspace's version, and each has its own entry in Cargo.lock.
let lock = ['native/Cargo.lock', readFileSync('native/Cargo.lock', 'utf8')];
for (const crate of ['sequence-core', 'sequence-mac'])
  lock = replaceOnce(...lock, new RegExp(`(\\nname = "${crate}"\\nversion = )"[^"]+"`), `$1"${version}"`);
const edits = [toml, lock];
// package.json and package-lock.json.
execFileSync('npm', ['version', version, '--no-git-tag-version', '--allow-same-version'], { stdio: 'ignore' });
for (const [file, text] of edits) writeFileSync(file, text);

console.log(`${current} → ${version}.`);
