import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseManifest } from '../src/features/updates/release.ts';
const manifest = { version: '0.1.1', versionCode: 1001, apkUrl: 'https://github.com/hern-n/musicalium/releases/download/v0.1.1/Musicalium-0.1.1.apk', sha256: 'a'.repeat(64), notes: 'Cambios' };
test('accepts a pinned valid release', () => assert.deepEqual(parseManifest(manifest), manifest));
test('rejects invalid URL, hash and version', () => {
  for (const change of [{ apkUrl: 'https://example.org/x.apk' }, { sha256:'broken' }, { versionCode:9001 }, {version:'0.0.1000'}]) assert.throws(() => parseManifest({ ...manifest, ...change }));
});
test('rejects unexpected artifact', () => assert.throws(() => parseManifest({...manifest, apkUrl: manifest.apkUrl.replace('Musicalium-0.1.1.apk','other.apk')})));
