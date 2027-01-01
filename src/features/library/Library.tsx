import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t, locale } from '../../i18n/i18n';
import { Copy, FileText, FolderOpen, MoreVertical, Pencil, Trash2, Move } from 'lucide-react';
import type { DocumentRecord } from '../../storage/library';
interface Props {
  records: DocumentRecord[];
  hasFolders: boolean;
  onOpen: (record: DocumentRecord) => void;
  onImport: () => void;
  onRemove: (id: string) => void;
  onRename: (record: DocumentRecord, name: string) => Promise<void>;
  onDeleteOriginal: (record: DocumentRecord) => Promise<void>;
  onCopyOriginal: (record: DocumentRecord) => Promise<void>;
  onMoveOriginal: (record: DocumentRecord) => Promise<void>;
  children: ReactNode;
}
export function Library({ records, hasFolders, onOpen, onImport, onRemove, onRename, onDeleteOriginal, onCopyOriginal, onMoveOriginal, children }: Props) {
  const [editing, setEditing] = useState<DocumentRecord | null>(null);
  const [menu, setMenu] = useState<DocumentRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const timer = useRef<number | null>(null);
  const longPressed = useRef(false);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && !target.closest('.context-menu, [data-menu-toggle]')) setMenu(null);
    }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setMenu(null); }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, []);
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
      <button className="document" onPointerDown={() => { longPressed.current = false; timer.current = window.setTimeout(() => { longPressed.current = true; setMenu(record); }, 600); }}
        onPointerUp={stopTimer} onPointerCancel={stopTimer} onPointerLeave={stopTimer}
        onContextMenu={event => { event.preventDefault(); stopTimer(); longPressed.current = true; setMenu(record); }}
        onClick={() => { if (!longPressed.current) onOpen(record); longPressed.current = false; }}>
        <FileText size={23}/><span><strong>{record.name}</strong><small>{(record.original.size / 1024 / 1024).toFixed(1)} MB · {new Date(record.lastOpened).toLocaleDateString(locale)}</small></span>
      </button>
      <button data-menu-toggle aria-label={t('documentActions', { name: record.name })} title={t('documentActions', { name: record.name })} aria-expanded={menu?.id === record.id} onClick={() => setMenu(current => current?.id === record.id ? null : record)}><MoreVertical size={18}/></button>
      <button aria-label={t('removeDocumentNamed', { name: record.name })} title={t('removeDocument')} onClick={() => onRemove(record.id)}><Trash2 size={18}/></button>
      {menu?.id === record.id && <div className="context-menu" role="menu" aria-label={t('documentActions', { name: record.name })}>
        <strong className="context-title">{record.name}</strong>
        <button role="menuitem" onClick={() => { setMenu(null); edit(record); }}><Pencil size={18}/>{t('rename')}</button>
        <button role="menuitem" disabled={busy} onClick={() => void runAction(() => onCopyOriginal(record))}><Copy size={18}/>{t('copyOriginal')}</button>
        <button role="menuitem" disabled={busy} onClick={() => void runAction(() => onMoveOriginal(record))}><Move size={18}/>{t('moveOriginal')}</button>
        <button role="menuitem" className="danger-action" disabled={busy} onClick={() => void runAction(() => onDeleteOriginal(record))}><Trash2 size={18}/>{t('deleteOriginal')}</button>
        {error && <p role="alert">{error}</p>}
      </div>}
    </li>)}</ul></section>}
    {children}
    {editing && <div className="edit-backdrop"><div className="edit-dialog" role="dialog" aria-modal="true" aria-label={t('rename')}>
      <label>{t('rename')}<input value={name} onChange={event => setName(event.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <div><button onClick={() => setEditing(null)}>{t('cancelled')}</button><button className="primary" onClick={() => void rename()}>{t('saveOriginal')}</button></div>
    </div></div>}
  </main>;
  async function runAction(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); setMenu(null); }
    catch (reason) { setError(String(reason)); }
    finally { setBusy(false); }
  }
}
