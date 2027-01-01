import { useRef, useState, type ReactNode } from 'react';
import { t, locale } from '../../i18n/i18n';
import { FileText, FolderOpen, Pencil, Trash2 } from 'lucide-react';
import type { DocumentRecord } from '../../storage/library';
interface Props {
  records: DocumentRecord[];
  hasFolders: boolean;
  onOpen: (record: DocumentRecord) => void;
  onImport: () => void;
  onRemove: (id: string) => void;
  onRename: (record: DocumentRecord, name: string) => Promise<void>;
  children: ReactNode;
}
export function Library({ records, hasFolders, onOpen, onImport, onRemove, onRename, children }: Props) {
  const [editing, setEditing] = useState<DocumentRecord | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const timer = useRef<number | null>(null);
  const longPressed = useRef(false);
  function edit(record: DocumentRecord) { setEditing(record); setName(record.name); setError(''); }
  function stopTimer() { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; }
  async function rename() {
    if (!editing || !name.trim()) return;
    try {
      const next = /\.pdf$/i.test(name.trim()) ? name.trim() : name.trim() + '.pdf';
      await onRename(editing, next);
      setEditing(null);
    } catch (reason) { setError(String(reason)); }
  }
  return <main className="library">
    {records.length === 0 && !hasFolders && <section className="welcome"><img src="./logo.png" alt="" /><h1>{t('welcome')}</h1><p>{t('welcomeDescription')}</p><button className="primary" onClick={onImport}><FolderOpen size={19}/> {t('openPdf')}</button></section>}
    {records.length > 0 && <section className="recent"><h2>{t('recentDocuments')}</h2><ul>{records.map(record => <li key={record.id}>
      <button className="document" onPointerDown={() => { longPressed.current = false; timer.current = window.setTimeout(() => { longPressed.current = true; edit(record); }, 600); }}
        onPointerUp={stopTimer} onPointerCancel={stopTimer} onPointerLeave={stopTimer}
        onContextMenu={event => { event.preventDefault(); stopTimer(); longPressed.current = true; edit(record); }}
        onClick={() => { if (!longPressed.current) onOpen(record); longPressed.current = false; }}>
        <FileText size={23}/><span><strong>{record.name}</strong><small>{(record.original.size / 1024 / 1024).toFixed(1)} MB · {new Date(record.lastOpened).toLocaleDateString(locale)}</small></span>
      </button>
      <button aria-label={t('rename')} onClick={() => edit(record)}><Pencil size={18}/></button>
      <button aria-label={t('removeDocumentNamed', { name: record.name })} title={t('removeDocument')} onClick={() => onRemove(record.id)}><Trash2 size={18}/></button>
    </li>)}</ul></section>}
    {children}
    {editing && <div className="edit-backdrop"><div className="edit-dialog" role="dialog" aria-modal="true" aria-label={t('rename')}>
      <label>{t('rename')}<input value={name} onChange={event => setName(event.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <div><button onClick={() => setEditing(null)}>{t('cancelled')}</button><button className="primary" onClick={() => void rename()}>{t('saveOriginal')}</button></div>
    </div></div>}
  </main>;
}
