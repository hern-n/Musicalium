import { t } from './i18n/i18n';
import { useCallback, useEffect, useState } from 'react';
import { FolderOpen, Settings, X } from 'lucide-react';
import { Library } from './features/library/Library';
import { Reader } from './features/reader/Reader';
import { Updates } from './features/updates/Updates';
import { importDocument, listDocuments, putDocument, removeDocument, type DocumentRecord } from './storage/library';
import { selectPdf } from './platform/files';
export function App() {
  const [records, setRecords] = useState<DocumentRecord[]>([]);
  const [selected, setSelected] = useState<DocumentRecord | null>(null);
  const [settings, setSettings] = useState(false);
  const [error, setError] = useState('');
  const refresh = useCallback(() => { void listDocuments().then(setRecords).catch(() => setError(t('libraryError'))); }, []);
  useEffect(refresh, [refresh]);
  async function openRecord(record: DocumentRecord) {
    const next = { ...record, lastOpened: Date.now() }; await putDocument(next); setSelected(next); refresh();
  }
  async function importFile() {
    try { const file = await selectPdf(); if (file) await openRecord(await importDocument(file)); }
    catch (e) { setError(String(e)); }
  }
  async function remove(id: string) {
    if (!confirm(t('confirmRemove'))) return;
    try { await removeDocument(id); refresh(); } catch { setError(t('removeError')); }
  }
  return <div className="app">
    {!selected && <header className="brand-bar"><div className="brand"><img src="./logo.png" alt=""/><span>Musicalium</span></div><div><button title={t('openPdf')} aria-label={t('openPdf')} onClick={importFile}><FolderOpen/></button><button title={t('settings')} aria-label={t('settings')} onClick={()=>setSettings(v=>!v)}><Settings/></button></div></header>}
    {error && <div className="error" role="alert">{error}<button aria-label={t('closeError')} onClick={() => setError('')}><X/></button></div>}
    {selected ? <Reader key={selected.id} record={selected} onExit={() => setSelected(null)} onSaved={refresh} /> : <Library records={records} onOpen={r=>void openRecord(r).catch(e=>setError(String(e)))} onImport={importFile} onRemove={remove}/>}
    {!selected && <aside hidden={!settings} className="settings"><div className="settings-head"><h1>{t('settings')}</h1><button aria-label={t('closeSettings')} onClick={()=>setSettings(false)}><X/></button></div><Updates/><p>{t('about')}</p></aside>}
  </div>;
}
