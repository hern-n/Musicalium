import { getLanguagePreference, setLanguagePreference, t } from './i18n/i18n';
import { useCallback, useEffect, useState } from 'react';
import { FolderOpen, Settings, X } from 'lucide-react';
import { Library } from './features/library/Library';
import { Reader } from './features/reader/Reader';
import { Updates } from './features/updates/Updates';
import { importDocument, listDocuments, putDocument, removeDocument, type DocumentRecord } from './storage/library';
import { incomingPdf, isAndroid, selectPdf } from './platform/files';
export function App() {
  const [records, setRecords] = useState<DocumentRecord[]>([]);
  const [selected, setSelected] = useState<DocumentRecord | null>(null);
  const [settings, setSettings] = useState(false);
  const [language, setLanguage] = useState(getLanguagePreference);
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>(() => {
    const value = localStorage.getItem('musicalium.theme');
    return value === 'light' || value === 'dark' ? value : 'system';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('musicalium.theme', theme);
  }, [theme]);
  const [error, setError] = useState('');
  const refresh = useCallback(() => { void listDocuments().then(setRecords).catch(() => setError(t('libraryError'))); }, []);
  useEffect(refresh, [refresh]);
  async function openRecord(record: DocumentRecord) {
    const next = { ...record, lastOpened: Date.now() }; await putDocument(next); setSelected(next); refresh();
  }
  async function importFile() {
    try { const file = await selectPdf(); if (file) await openRecord(await importDocument(file.file, file.source)); }
    catch (e) { setError(String(e)); }
  }
  useEffect(() => {
    if (!isAndroid() || selected) return;
    let active = true;
    let reading = false;
    async function checkIncoming() {
      if (reading || document.hidden) return;
      reading = true;
      try {
        const result = await incomingPdf();
        if (!result || !active) return;
        const record = await importDocument(result.file, result.source);
        if (active) { setSettings(false); setSelected(record); refresh(); }
      } catch (error) {
        if (active) setError(String(error));
      } finally { reading = false; }
    }
    const timer = window.setInterval(() => void checkIncoming(), 700);
    return () => { active = false; clearInterval(timer); };
  }, [refresh, selected]);
  async function remove(id: string) {
    if (!confirm(t('confirmRemove'))) return;
    try { await removeDocument(id); refresh(); } catch { setError(t('removeError')); }
  }
  return <div className="app">
    {!selected && !settings && <header className="brand-bar"><div className="brand"><img src="./logo.png" alt=""/><span>Musicalium</span></div><div><button title={t('openPdf')} aria-label={t('openPdf')} onClick={importFile}><FolderOpen/></button><button title={t('settings')} aria-label={t('settings')} onClick={()=>setSettings(true)}><Settings/></button></div></header>}
    {error && <div className="error" role="alert">{error}<button aria-label={t('closeError')} onClick={() => setError('')}><X/></button></div>}
    {selected ? <Reader key={selected.id} record={selected} onExit={() => setSelected(null)} onSaved={refresh} theme={theme} /> : !settings && <Library records={records} onOpen={r=>void openRecord(r).catch(e=>setError(String(e)))} onImport={importFile} onRemove={remove}/>}
    <main hidden={!settings || Boolean(selected)} className="settings">
      <header className="settings-head">
        <h1>{t('settings')}</h1>
        <button aria-label={t('closeSettings')} onClick={() => setSettings(false)}><X/></button>
      </header>
      <div className="settings-content">
        <section className="settings-preferences">
          <h2>{t('preferences')}</h2>
          <label>{t('theme')} <select value={theme} onChange={event => {
            const value = event.target.value;
            if (value === 'system' || value === 'light' || value === 'dark') setTheme(value);
          }}><option value="system">{t('themeSystem')}</option><option value="light">{t('themeLight')}</option><option value="dark">{t('themeDark')}</option></select></label>
          <label>{t('language')} <select value={language} onChange={event => {
            const value = event.target.value;
            if (value === 'system' || value === 'es' || value === 'en') {
              setLanguagePreference(value);
              setLanguage(value);
            }
          }}><option value="system">{t('themeSystem')}</option><option value="es" lang="es">Español</option><option value="en" lang="en">English</option></select></label>
        </section>
        <Updates/>
      </div>
    </main>
  </div>;
}
