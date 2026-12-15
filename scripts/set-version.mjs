// Usage: node scripts/set-version.mjs 0.3.0
import { readFileSync, writeFileSync } from 'node:fs';

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('Usage: node scripts/set-version.mjs <X.Y.Z>');
  process.exit(1);
}
const file = (path) => new URL(`../${path}`, import.meta.url);
const update = (path, change) => {
  const json = JSON.parse(readFileSync(file(path), 'utf8'));
  change(json);
  writeFileSync(file(path), JSON.stringify(json, null, 2) + '\n');
};
update('package.json', (j) => { j.version = version; });
update('apps/mobile/package.json', (j) => { j.version = version; if (j.dependencies?.['@deepsleep/domain']) j.dependencies['@deepsleep/domain'] = version; });
update('apps/mobile/app.json', (j) => { j.expo.version = version; });
update('apps/web/package.json', (j) => { j.version = version; j.dependencies['@deepsleep/domain'] = version; });
update('packages/domain/package.json', (j) => { j.version = version; });
console.log(`Set version ${version}. Remember to bump ios.buildNumber and android.versionCode in apps/mobile/app.json for store builds.`);
