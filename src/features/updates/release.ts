export const PACKAGE_ID = 'es.hernn.musicalium';
export const RELEASE_REPOSITORY = 'hern-n/musicalium';
export interface ReleaseManifest { version: string; versionCode: number; apkUrl: string; sha256: string; notes: string; }
export function parseManifest(input: unknown): ReleaseManifest {
  if (!input || typeof input !== 'object') throw new Error('Manifiesto inválido');
  const x = input as Record<string, unknown>;
  if (typeof x.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(x.version) ||
    !Number.isSafeInteger(x.versionCode) || Number(x.versionCode) <= 0 ||
    typeof x.apkUrl !== 'string' || typeof x.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(x.sha256) ||
    typeof x.notes !== 'string' || x.notes.length > 20000) throw new Error('Manifiesto inválido');
  const expected = 'https://github.com/' + RELEASE_REPOSITORY + '/releases/download/v' + x.version + '/Musicalium-' + x.version + '.apk';
  if (x.apkUrl !== expected) throw new Error('URL de actualización no autorizada');
  const [major, minor, patch] = x.version.split('.').map(Number);
  if (minor > 999 || patch > 999 || major * 1_000_000 + minor * 1000 + patch !== x.versionCode || Number(x.versionCode) > 2_100_000_000) throw new Error('Versión incoherente');
  return { version: x.version, versionCode: Number(x.versionCode), apkUrl: x.apkUrl, sha256: x.sha256.toLowerCase(), notes: x.notes };
}
