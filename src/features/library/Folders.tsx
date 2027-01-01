import { useEffect, useState } from 'react';
import { ArrowLeft, Copy, ExternalLink, Move, Pencil, RefreshCw, Search, Share2, Trash2 } from 'lucide-react';
import { t } from '../../i18n/i18n';
import { listFolder, renamePdf, sharePdf, type FolderEntry, type FolderReference } from '../../platform/files';
import { ContextMenu, type ContextAction } from '../../components/ContextMenu';
import { LibraryItem, type LibraryLayout } from './LibraryItem';

export interface FolderLocation {
  root: FolderReference;
  path: FolderEntry[];
}

interface Props {
  folders: FolderReference[];
  layout: LibraryLayout;
  location: FolderLocation | null;
  onNavigate: (location: FolderLocation | null) => void;
  onOpen: (entry: FolderEntry) => void;
  onRenamed: (oldUri: string, uri: string, name: string) => Promise<void>;
  onRenameRoot: (folder: FolderReference, uri: string, name: string, tree?: string) => void;
  onRemoveRoot: (folder: FolderReference) => void;
  onCopy: (entry: FolderEntry) => Promise<void>;
  onMove: (entry: FolderEntry) => Promise<void>;
  onDelete: (entry: FolderEntry) => Promise<void>;
  onOpenLocation: (entry: FolderEntry) => Promise<void>;
}

export function Folders({ folders, layout, location, onNavigate, onOpen, onRenamed, onRenameRoot, onRemoveRoot, onCopy, onMove, onDelete, onOpenLocation }: Props) {
  const [entries, setEntries] = useState<{ location: FolderLocation; items: FolderEntry[] }>();
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<FolderEntry | null>(null);
  const [name, setName] = useState('');
  const [renameError, setRenameError] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [menu, setMenu] = useState<{ entry: FolderEntry; x: number; y: number } | null>(null);
  const current = location?.path.at(-1);
  function refresh() { setRevision(value => value + 1); }
  useEffect(() => {
    if (!location) return;
    let active = true;
    setError('');
    void listFolder(location.root.tree, current?.id).then(items => {
      if (active) setEntries({ location, items });
    }).catch(reason => {
      if (active) { setEntries({ location, items: [] }); setError(String(reason)); }
    });
    return () => { active = false; };
  }, [location, current, revision]);
  useEffect(() => {
    const refreshVisible = () => { if (!document.hidden) refresh(); };
    window.addEventListener('focus', refreshVisible);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      window.removeEventListener('focus', refreshVisible);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, []);
  function navigate(next: FolderLocation | null) {
    setMenu(null);
    setQuery('');
    setError('');
    onNavigate(next);
  }
  async function rename() {
    const next = name.trim();
    if (!editing || !next || renaming) return;
    setRenaming(true);
    setRenameError('');
    try {
      const result = await renamePdf(editing.uri, editing.mime === 'application/pdf' && !/\.pdf$/i.test(next) ? next + '.pdf' : next);
      const root = !location && folders.find(folder => folder.uri === editing.uri);
      if (root) onRenameRoot(root, result.uri, result.name ?? next, result.tree);
      else {
        if (!editing.folder) await onRenamed(editing.uri, result.uri, result.name ?? next);
        refresh();
      }
      setEditing(null);
    } catch (reason) { setRenameError(String(reason)); }
    finally { setRenaming(false); }
  }

  function actions(entry: FolderEntry): ContextAction[] {
    const root = !location && folders.find(folder => folder.uri === entry.uri);
    const result: ContextAction[] = [
      { label: t('openInExplorer'), icon: ExternalLink, onSelect: () => onOpenLocation(entry) },
      { label: t('rename'), icon: Pencil, onSelect: () => { setEditing(entry); setName(entry.name); setRenameError(''); } },
    ];
    if (root) result.push({ label: t('removeSavedFolder'), icon: Trash2, onSelect: () => onRemoveRoot(root) });
    if (!entry.folder) result.push(
      { label: t('copyOriginal'), icon: Copy, onSelect: async () => { await onCopy(entry); refresh(); } },
      { label: t('moveOriginal'), icon: Move, onSelect: async () => { await onMove(entry); refresh(); } },
      { label: t('shareFile'), icon: Share2, onSelect: () => sharePdf(entry.uri) },
      { label: t('deleteOriginal'), icon: Trash2, danger: true, onSelect: async () => { await onDelete(entry); refresh(); } },
    );
    return result;
  }

  if (!folders.length && !location) return null;
  const items = location
    ? (entries?.location === location ? entries.items : []).filter(entry => entry.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
    : folders.map(folder => ({ id: folder.tree, uri: folder.uri, name: folder.name, folder: true, mime: 'vnd.android.document/directory' }));
  return <section className={location ? 'folder-browser folder-screen' : 'folder-browser'}>
    {location ? <>
      <header className="folder-header">
        <button aria-label={t('goBack')} onClick={() => navigate(current ? { ...location, path: location.path.slice(0, -1) } : null)}><ArrowLeft size={20}/></button>
        <h1>{current?.name ?? location.root.name}</h1>
        <label className="folder-search">
          <Search size={18} aria-hidden="true"/>
          <input type="search" aria-label={t('searchFiles')} placeholder={t('searchFiles')}
            value={query} onChange={event => setQuery(event.target.value)}/>
        </label>
        <button aria-label={t('refreshFolder')} onClick={refresh}><RefreshCw size={18}/></button>
      </header>
      {error && <p role="alert">{error}</p>}
      {!error && entries?.location === location && !items.length && <p>{t('noFolderEntries')}</p>}
    </> : <h2>{t('folders')}</h2>}
    <ul className={`library-items ${layout}`}>{items.map(entry => <LibraryItem key={entry.id}
      name={entry.name} layout={layout} folder={entry.folder}
      preview={!entry.folder && entry.mime === 'application/pdf' ? entry.uri : undefined}
      expanded={menu?.entry.uri === entry.uri} onMenu={(x, y) => setMenu({ entry, x, y })}
      onOpen={() => {
        if (!entry.folder) { onOpen(entry); return; }
        if (location) navigate({ ...location, path: [...location.path, entry] });
        else {
          const root = folders.find(folder => folder.tree === entry.id);
          if (root) navigate({ root, path: [] });
        }
      }}/>)}</ul>
    {menu && <ContextMenu label={t('documentActions', { name: menu.entry.name })} x={menu.x} y={menu.y}
      onClose={() => setMenu(null)} actions={actions(menu.entry)}/>}
    {editing && <div className="edit-backdrop"><form className="edit-dialog" role="dialog" aria-modal="true" aria-label={t('rename')}
      onSubmit={event => { event.preventDefault(); void rename(); }}>
      <label>{t('rename')}<input value={name} onChange={event => setName(event.target.value)} /></label>
      {renameError && <p role="alert">{renameError}</p>}
      <div><button type="button" disabled={renaming} onClick={() => setEditing(null)}>{t('cancel')}</button>
        <button className="primary" disabled={renaming || !name.trim()}>{t('saveName')}</button></div>
    </form></div>}
  </section>;
}
