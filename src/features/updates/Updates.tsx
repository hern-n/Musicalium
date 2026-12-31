import { t } from '../../i18n/i18n';
import { useCallback, useEffect, useState } from 'react';
import { isTauri, invoke } from '@tauri-apps/api/core';
import { parseManifest, type ReleaseManifest, RELEASE_REPOSITORY } from './release';
import pkg from '../../../package.json';
import config from '../../../src-tauri/tauri.conf.json';
const KEY = 'musicalium.update.lastCheck';
const PREF = 'musicalium.update.auto';
const isAndroid = () => isTauri() && /Android/i.test(navigator.userAgent);
export function Updates() {
  const [auto, setAuto] = useState(() => localStorage.getItem(PREF) !== 'false');
  const [release, setRelease] = useState<ReleaseManifest | null>(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const available = isAndroid();
  const check = useCallback(async (manual = false) => {
    if (!available || (!manual && !navigator.onLine)) return;
    if (!manual && Date.now() - Number(localStorage.getItem(KEY) ?? 0) < 86400000) return;
    localStorage.setItem(KEY, String(Date.now()));
    setLoading(true);
    try {
      const { fetch } = await import('@tauri-apps/plugin-http');
      const response = await fetch('https://github.com/' + RELEASE_REPOSITORY + '/releases/latest/download/update.json', { connectTimeout: 8000, maxRedirections: 5 });
      if (response.status === 404) { setStatus(t('noReleases')); return; }
      if (!response.ok) throw new Error('Consulta no disponible');
      const manifest = parseManifest(await response.json());
      if (manifest.versionCode > config.bundle.android.versionCode) { setRelease(manifest); setStatus(t('newVersion')); }
      else { setRelease(null); setStatus(t('upToDate')); }
    } catch { setStatus(t('checkFailed')); }
    finally { setLoading(false); }
  }, [available]);
  useEffect(() => { if (!auto || !available) return; const timer = setTimeout(() => { void check(); }, 1500); return () => clearTimeout(timer); }, [auto, available, check]);
  async function install() {
    if (!release || loading) return;
    setLoading(true); setStatus(t('downloading'));
    try { await invoke('install_android_update', { manifest: release }); setStatus(t('confirmInstall')); }
    catch (error) { setStatus(String(error)); }
    finally { setLoading(false); }
  }
  return <section className="updates"><h2>{t('updates')}</h2><p>{t('versionDescription', { version: pkg.version })}</p>{available ? <><label><input type="checkbox" checked={auto} onChange={e => { setAuto(e.target.checked); localStorage.setItem(PREF, String(e.target.checked)); }} /> {t('automaticUpdates')}</label><button disabled={loading} onClick={() => void check(true)}>{t('checkUpdates')}</button>{release && <div><h3>Musicalium {release.version}</h3><p className="release-notes">{release.notes}</p><button className="primary" disabled={loading} onClick={install}>{t('update')}</button></div>}</> : <p>{t('updatesUnavailable')}</p>}{status && <p role="status">{status}</p>}</section>;
}
