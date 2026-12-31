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
  const refresh = useCallback(() => { void listDocuments().then(setRecords).catch(() => setError('No se pudo abrir la biblioteca local.')); }, []);
  useEffect(refresh, [refresh]);
  async function openRecord(record: DocumentRecord) {
    const next = { ...record, lastOpened: Date.now() }; await putDocument(next); setSelected(next); refresh();
  }
  async function importFile() {
    try { const file = await selectPdf(); if (file) await openRecord(await importDocument(file)); }
    catch (e) { setError(String(e)); }
  }
  async function remove(id: string) {
    if (!confirm('¿Quitar este documento y su copia de trabajo de Musicalium? El archivo original del dispositivo no se elimina.')) return;
    try { await removeDocument(id); refresh(); } catch { setError('No se pudo quitar el documento.'); }
  }
  return <div className="app">
    {!selected && <header className="brand-bar"><div className="brand"><img src="./logo.png" alt=""/><span>Musicalium</span></div><div><button title="Abrir PDF" aria-label="Abrir PDF" onClick={importFile}><FolderOpen/></button><button title="Ajustes" aria-label="Ajustes" onClick={()=>setSettings(v=>!v)}><Settings/></button></div></header>}
    {error && <div className="error" role="alert">{error}<button aria-label="Cerrar error" onClick={() => setError('')}><X/></button></div>}
    {selected ? <Reader key={selected.id} record={selected} onExit={() => setSelected(null)} onSaved={refresh} /> : <Library records={records} onOpen={r=>void openRecord(r).catch(e=>setError(String(e)))} onImport={importFile} onRemove={remove}/>}
    {!selected && <aside hidden={!settings} className="settings"><div className="settings-head"><h1>Ajustes</h1><button aria-label="Cerrar ajustes" onClick={()=>setSettings(false)}><X/></button></div><Updates/><p>Proyecto independiente de código abierto. Sin cuentas ni anuncios.</p></aside>}
  </div>;
}
