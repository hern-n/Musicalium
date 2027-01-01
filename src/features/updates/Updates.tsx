import { t } from '../../i18n/i18n';
import { useState } from 'react';
import { isTauri, invoke } from '@tauri-apps/api/core';
import { parseManifest, type ReleaseManifest } from './release';
import changelog from '../../../CHANGELOG.md?raw';
import pkg from '../../../package.json';
import config from '../../../src-tauri/tauri.conf.json';
const isAndroid = () => isTauri() && /Android/i.test(navigator.userAgent);
export function Updates() {
  const [release, setRelease] = useState<ReleaseManifest | null>(null);
  const [status, setStatus] = useState('');
  const [diagnostics, setDiagnostics] = useState('');
  const [loading, setLoading] = useState(false);
  const available = isAndroid();
  async function check() {
    if (!available || loading) return;
    setLoading(true);
    setDiagnostics('');
    try {
      const response = await invoke<{ status: number; body?: string }>('check_android_update');
      if (response.status === 404) { setRelease(null); setStatus(t('noReleases')); return; }
      if (response.status !== 200 || response.body === undefined) {
        throw new Error(`GET update.json: HTTP ${response.status}`);
      }
      const manifest = parseManifest(JSON.parse(response.body));
      if (manifest.versionCode > config.bundle.android.versionCode) { setRelease(manifest); setStatus(t('newVersion')); }
      else { setRelease(null); setStatus(t('upToDate')); }
    } catch (error) {
      setStatus(t('checkFailed'));
      setDiagnostics(error instanceof Error ? error.stack ?? error.message : String(error));
    }
    finally { setLoading(false); }
  }
  async function install() {
    if (!release || loading) return;
    setLoading(true); setDiagnostics(''); setStatus(t('downloading'));
    try { await invoke('install_android_update', { manifest: release }); setStatus(t('confirmInstall')); }
    catch (error) {
      setStatus(t('installFailed'));
      setDiagnostics(error instanceof Error ? error.stack ?? error.message : String(error));
    }
    finally { setLoading(false); }
  }
  return <section className="updates"><h2>{t('updates')}</h2><p>{t('versionDescription', { version: pkg.version })}</p><p className="release-notes">{changelog.split(/\n## /).find(section => section.startsWith(pkg.version + ' '))?.trim()}</p>{available ? <><button disabled={loading} onClick={() => void check()}>{t('checkUpdates')}</button>{release && <div><h3>Musicalium {release.version}</h3><p className="release-notes">{release.notes}</p><button className="primary" disabled={loading} onClick={install}>{t('update')}</button></div>}</> : <p>{t('updatesUnavailable')}</p>}{status && <p role="status">{status}</p>}{diagnostics && <pre className="update-diagnostics">{diagnostics}</pre>}</section>;
}
