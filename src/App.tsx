import { ChoiceMenu } from './components/ChoiceMenu';
import { getLanguagePreference, setLanguagePreference, t } from './i18n/i18n';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Settings, X } from 'lucide-react';
import type { LibraryLayout } from './features/library/LibraryItem';
import { Library } from './features/library/Library';
import { Reader } from './features/reader/Reader';
import { Folders, type FolderLocation } from './features/library/Folders';
import { useDialogs } from './components/Dialogs';
import { Updates } from './features/updates/Updates';
import { importDocument, listDocuments, putDocument, removeDocument, type DocumentRecord } from './storage/library';
import { copyOriginalPdf, deleteOriginalPdf, incomingPdf, isAndroid, moveOriginalPdf, openExternalFile, openFolderDocument, openInFileExplorer, renamePdf, selectFolder, selectPdf, type FolderEntry, type FolderReference } from './platform/files';
export function App() {
  const dialogs = useDialogs();
  const [records, setRecords] = useState<DocumentRecord[]>([]);
  const [selected, setSelected] = useState<DocumentRecord | null>(null);
  const [addMenu, setAddMenu] = useState(false);
  const [folders, setFolders] = useState<FolderReference[]>(() => {
    try { return JSON.parse(localStorage.getItem('musicalium.folders') || '[]'); } catch { return []; }
  });
  const [folderLocation, setFolderLocation] = useState<FolderLocation | null>(null);
  const [libraryLayout, setLibraryLayout] = useState<LibraryLayout>(() =>
    localStorage.getItem('musicalium.libraryLayout') === 'grid' ? 'grid' : 'list'
  );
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
  function updateFolders(next: FolderReference[]) {
    setFolders(next);
    localStorage.setItem('musicalium.folders', JSON.stringify(next));
  }
  async function addFolder() {
    try {
      const folder = await selectFolder();
      if (folder && !folders.some(existing => existing.tree === folder.tree)) updateFolders([...folders, folder]);
    } catch (reason) { setError(String(reason)); }
  }
  async function openFolderEntry(entry: FolderEntry) {
    try {
      if (entry.mime !== 'application/pdf') {
        await openExternalFile(entry.uri);
        return;
      }
      const result = await openFolderDocument(entry.uri);
      const existing = records.find(record => record.source === entry.uri);
      if (existing) {
        const updated = { ...existing, name: result.file.name, original: result.file };
        await openRecord(updated);
        return;
      }
      await openRecord(await importDocument(result.file, result.source));
    } catch (reason) { setError(String(reason)); }
  }
  async function renameRecord(record: DocumentRecord, name: string) {
    if (!record.source) throw new Error(t('sourceUnavailable'));
    const result = await renamePdf(record.source, name);
    await putDocument({ ...record, source: result.uri, name: result.name ?? name });
    refresh();
  }
  async function remove(id: string) {
    try { await removeDocument(id); refresh(); } catch { setError(t('removeError')); }
  }
  async function deleteOriginal(record: DocumentRecord) {
    if (!record.source) throw new Error(t('sourceUnavailable'));
    if (!await dialogs.confirm(t('confirmDeleteOriginal', { name: record.name }), t('deleteOriginal'))) return;
    await deleteOriginalPdf(record.source);
    await removeDocument(record.id);
    refresh();
  }
  async function copyOriginal(record: DocumentRecord) {
    if (!record.source) throw new Error(t('sourceUnavailable'));
    await copyOriginalPdf(record.source);
  }
  async function moveOriginal(record: DocumentRecord) {
    if (!record.source) throw new Error(t('sourceUnavailable'));
    const target = await selectFolder();
    if (!target || target.tree === record.source) return;
    if (!await dialogs.confirm(t('confirmMoveOriginal', { name: record.name, folder: target.name }), t('moveOriginal'))) return;
    const moved = await moveOriginalPdf(record.source, target.tree);
    if (moved.uri) await putDocument({ ...record, source: moved.uri, name: moved.name ?? record.name });
    refresh();
  }
  async function copyFolderEntry(entry: FolderEntry) { await copyOriginalPdf(entry.uri); }
  async function deleteFolderEntry(entry: FolderEntry) {
    if (!await dialogs.confirm(t('confirmDeleteOriginal', { name: entry.name }), t('deleteOriginal'))) return;
    await deleteOriginalPdf(entry.uri);
    for (const record of records.filter(item => item.source === entry.uri)) await removeDocument(record.id);
    refresh();
  }
  async function moveFolderEntry(entry: FolderEntry) {
    const target = await selectFolder();
    if (!target || !await dialogs.confirm(t('confirmMoveOriginal', { name: entry.name, folder: target.name }), t('moveOriginal'))) return;
    const moved = await moveOriginalPdf(entry.uri, target.tree);
    for (const record of records.filter(item => item.source === entry.uri)) {
      await putDocument({ ...record, source: moved.uri ?? entry.uri, name: moved.name ?? record.name });
    }
    refresh();
  }
  return <div className="app">
    {dialogs.dialog}
    {!selected && !settings && <header className="brand-bar"><div className="brand"><img src="./logo.png" alt=""/><span>Musicalium</span></div><div><span className="add-container"><button title={t('add')} aria-label={t('add')} aria-expanded={addMenu} onClick={() => setAddMenu(value => !value)}><Plus/></button>{addMenu && <div className="add-menu"><button onClick={() => { setAddMenu(false); void importFile(); }}>{t('addDocument')}</button>{isAndroid() && <button onClick={() => { setAddMenu(false); void addFolder(); }}>{t('addFolder')}</button>}</div>}</span><button title={t('settings')} aria-label={t('settings')} onClick={()=>setSettings(true)}><Settings/></button></div></header>}
    {error && <div className="error" role="alert">{error}<button aria-label={t('closeError')} onClick={() => setError('')}><X/></button></div>}
    {selected ? <Reader key={selected.id} record={selected} onExit={() => setSelected(null)} onSaved={refresh} theme={theme} /> : !settings && <Library layout={libraryLayout} folderOpen={Boolean(folderLocation)} records={records} onOpen={r=>void openRecord(r).catch(e=>setError(String(e)))} onImport={importFile} onRemove={remove} onRename={renameRecord} onDeleteOriginal={deleteOriginal} onCopyOriginal={copyOriginal} onMoveOriginal={moveOriginal} onOpenInExplorer={record => record.source ? openInFileExplorer(record.source) : Promise.reject(new Error(t('sourceUnavailable')))} hasFolders={folders.length > 0}><Folders folders={folders} layout={libraryLayout} location={folderLocation} onNavigate={setFolderLocation}
      onRemoveRoot={folder => updateFolders(folders.filter(item => item.tree !== folder.tree))} onOpen={entry => void openFolderEntry(entry)} onCopy={copyFolderEntry} onMove={moveFolderEntry} onDelete={deleteFolderEntry} onOpenLocation={entry => openInFileExplorer(entry.uri, entry.folder)} onRenamed={async (oldUri, uri, name) => {
      for (const record of records.filter(item => item.source === oldUri)) await putDocument({ ...record, source: uri, name });
      refresh();
    }} onRenameRoot={(folder, uri, name, tree) => updateFolders(folders.map(item => item.tree === folder.tree ? { ...item, uri, name, tree: tree ?? item.tree } : item))}/></Library>}
    <main hidden={!settings || Boolean(selected)} className="settings">
      <header className="settings-head">
        <h1>{t('settings')}</h1>
        <button aria-label={t('closeSettings')} onClick={() => setSettings(false)}><X/></button>
      </header>
      <div className="settings-content">
        <section className="settings-preferences">
          <h2>{t('preferences')}</h2>
          <div className="preference-row">{t('theme')} <ChoiceMenu label={t('theme')} value={theme} onChange={setTheme}
            options={[{ value: 'system', label: t('themeSystem') }, { value: 'light', label: t('themeLight') }, { value: 'dark', label: t('themeDark') }]}/></div>
          <div className="preference-row">{t('libraryLayout')} <ChoiceMenu label={t('libraryLayout')} value={libraryLayout}
            onChange={value => {
              localStorage.setItem('musicalium.libraryLayout', value);
              setLibraryLayout(value);
            }}
            options={[{ value: 'list', label: t('listLayout') }, { value: 'grid', label: t('gridLayout') }]}/></div>
          <div className="preference-row">{t('language')} <ChoiceMenu label={t('language')} value={language}
            onChange={value => { setLanguagePreference(value); setLanguage(value); }}
            options={[{ value: 'system', label: t('themeSystem') }, { value: 'es', label: 'Español' }, { value: 'en', label: 'English' }]}/></div>
        </section>
        <Updates/>
      </div>
    </main>
  </div>;
}
