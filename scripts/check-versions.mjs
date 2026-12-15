// Fails when the mobile app and web dashboard (and shared packages) disagree on the version.
// `node scripts/set-version.mjs X.Y.Z` updates every place at once.
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const versions = {
  'package.json': read('package.json').version,
  'apps/mobile/package.json': read('apps/mobile/package.json').version,
  'apps/mobile/app.json (expo.version)': read('apps/mobile/app.json').expo.version,
  'apps/web/package.json': read('apps/web/package.json').version,
  'packages/domain/package.json': read('packages/domain/package.json').version,
  'apps/mobile dependency on @deepsleep/domain': read('apps/mobile/package.json').dependencies?.['@deepsleep/domain'] ?? read('packages/domain/package.json').version,
  'apps/web dependency on @deepsleep/domain': read('apps/web/package.json').dependencies['@deepsleep/domain'],
};
const unique = new Set(Object.values(versions));
if (unique.size !== 1) {
  console.error('Version mismatch between the app and the web dashboard:');
  for (const [file, version] of Object.entries(versions)) console.error(`  ${version.padEnd(10)} ${file}`);
  console.error('Run: node scripts/set-version.mjs <X.Y.Z>');
  process.exit(1);
}
console.log(`All versions agree: ${[...unique][0]}`);
