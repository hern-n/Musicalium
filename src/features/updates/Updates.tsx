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
    setStatus('');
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
      setRelease(null);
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
  const notes = release?.notes ?? changelog.split(/\n## /).find(section => section.startsWith(pkg.version + ' '))?.trim();
  return <section className="updates">
    <h2>{t('updates')}</h2>
    <div className="updates-panel">
      <div className="updates-controls">
        <p>{t('versionDescription', { version: pkg.version })}</p>
        {available && <div className="updates-actions">
          <button disabled={loading} onClick={() => void check()}>{t('checkUpdates')}</button>
          {release && <button className="primary" disabled={loading} onClick={install}>{t('update')}</button>}
        </div>}
      </div>
      {!available && <p>{t('updatesUnavailable')}</p>}
      {status && <p role="status">{status}{release && ` · ${release.version}`}</p>}
      {diagnostics && <pre className="update-diagnostics">{diagnostics}</pre>}
    </div>
    <p className="release-notes">{notes}</p>
  </section>;
}
