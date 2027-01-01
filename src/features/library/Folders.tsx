import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, FileText, Folder, Pencil, RefreshCw } from 'lucide-react';
import { t } from '../../i18n/i18n';
import { listFolder, renamePdf, type FolderEntry, type FolderReference } from '../../platform/files';

interface Props {
  folders: FolderReference[];
  onOpen: (entry: FolderEntry) => void;
  onRenamed: (oldUri: string, uri: string, name: string) => Promise<void>;
  onRenameRoot: (folder: FolderReference, uri: string, name: string, tree?: string) => void;
}

export function Folders({ folders, onOpen, onRenamed, onRenameRoot }: Props) {
  const timer = useRef<number | null>(null);
  const longPressed = useRef(false);
  const [selected, setSelected] = useState<FolderReference | null>(null);
  const [path, setPath] = useState<FolderEntry[]>([]);
  const [entries, setEntries] = useState<FolderEntry[]>([]);
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<FolderEntry | null>(null);
  const [name, setName] = useState('');
  useEffect(() => {
    if (!selected) return;
    let active = true;
    setError('');
    void listFolder(selected.tree, path.at(-1)?.id).then(items => {
      if (active) setEntries(items);
    }).catch(reason => {
      if (active) { setEntries([]); setError(String(reason)); }
    });
    return () => { active = false; };
  }, [selected, path, revision]);
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setRevision(value => value + 1); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  function stopTimer() { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; }
  function edit(entry: FolderEntry) { setEditing(entry); setName(entry.name); }
  async function rename() {
    if (!editing || !name.trim()) return;
    try {
      const result = await renamePdf(editing.uri, name.trim());
      if (selected && editing.uri === selected.uri) {
        onRenameRoot(selected, result.uri, result.name ?? name.trim(), result.tree);
        setSelected(null);
        setPath([]);
      } else {
        if (!editing.folder) await onRenamed(editing.uri, result.uri, result.name ?? name.trim());
        setRevision(value => value + 1);
      }
      setEditing(null);
    } catch (reason) { setError(String(reason)); }
  }
  if (!folders.length) return null;
  return <section className="folder-browser">
    <h2>{t('folders')}</h2>
    {!selected ? <ul>{folders.map(folder => <li key={folder.tree}>
      <button className="document" onPointerDown={() => { longPressed.current = false; timer.current = window.setTimeout(() => { longPressed.current = true; edit({ id: '', uri: folder.uri, name: folder.name, folder: true }); }, 600); }} onPointerUp={stopTimer} onPointerCancel={stopTimer} onPointerLeave={stopTimer} onClick={() => { if (!longPressed.current) { setSelected(folder); setPath([]); setQuery(''); } longPressed.current = false; }}><Folder size={20}/>{folder.name}</button>
      <button aria-label={t('rename')} onClick={() => edit({ id: '', uri: folder.uri, name: folder.name, folder: true })}><Pencil size={18}/></button>
    </li>)}</ul> : <>
      <div className="folder-header">
        <button aria-label={t('backToLibrary')} onClick={() => path.length ? setPath(path.slice(0, -1)) : setSelected(null)}><ArrowLeft size={20}/></button>
        <strong>{path.at(-1)?.name ?? selected.name}</strong>
        <button aria-label={t('refreshFolder')} onClick={() => setRevision(value => value + 1)}><RefreshCw size={18}/></button>
      </div>
      <input type="search" aria-label={t('searchFiles')} placeholder={t('searchFiles')} value={query} onChange={event => setQuery(event.target.value)} />
      {error && <p role="alert">{error}</p>}
      <ul>{entries.filter(entry => entry.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map(entry => <li key={entry.uri}>
        <button className="document" onPointerDown={() => { longPressed.current = false; timer.current = window.setTimeout(() => { longPressed.current = true; edit(entry); }, 600); }} onPointerUp={stopTimer} onPointerCancel={stopTimer} onPointerLeave={stopTimer} onClick={() => { if (!longPressed.current) { if (entry.folder) { setPath([...path, entry]); setQuery(''); } else onOpen(entry); } longPressed.current = false; }}>
          {entry.folder ? <Folder size={20}/> : <FileText size={20}/>}<span>{entry.name}</span>
        </button>
        <button aria-label={t('rename')} onClick={() => edit(entry)}><Pencil size={18}/></button>
      </li>)}</ul>
    </>}
    {editing && <div className="edit-backdrop"><div className="edit-dialog" role="dialog" aria-modal="true" aria-label={t('rename')}>
      <label>{t('rename')}<input value={name} onChange={event => setName(event.target.value)} /></label>
      <div><button onClick={() => setEditing(null)}>{t('cancelled')}</button><button className="primary" onClick={() => void rename()}>{t('saveOriginal')}</button></div>
    </div></div>}
  </section>;
}
