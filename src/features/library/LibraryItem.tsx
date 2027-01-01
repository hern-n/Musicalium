import { localEngine } from '@embedpdf/engine';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FileText, Folder, MoreVertical } from 'lucide-react';
import { t } from '../../i18n/i18n';
import { openFolderDocument } from '../../platform/files';

export type LibraryLayout = 'list' | 'grid';

let engine: ReturnType<typeof localEngine> | undefined;
let queue: Promise<unknown> = Promise.resolve();
const thumbnails = new WeakMap<Blob, Blob>();

function renderThumbnail(source: Blob | string, signal: AbortSignal) {
  const job = queue.then(async () => {
    signal.throwIfAborted();
    const file = typeof source === 'string' ? (await openFolderDocument(source)).file : source;
    signal.throwIfAborted();
    const cached = thumbnails.get(file);
    if (cached) return cached;
    const renderer = engine ??= localEngine();
    const bytes = await file.arrayBuffer();
    signal.throwIfAborted();
    const document = await renderer.open({ kind: 'bytes', bytes });
    try {
      signal.throwIfAborted();
      const page = (await document.pages.list()).pages[0];
      if (!page) return undefined;
      const image = await document.page(page.ref).render.image({ viewport: { kind: 'thumbnail' } });
      const thumbnail = await image.blob();
      thumbnails.set(file, thumbnail);
      return thumbnail;
    } finally {
      await document.close();
    }
  });
  queue = job.catch(() => {});
  return job;
}

function Thumbnail({ source }: { source: Blob | string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [preview, setPreview] = useState<{ source: Blob | string; url: string }>();
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void renderThumbnail(source, controller.signal).then(result => {
        if (!result || controller.signal.aborted) return;
        url = URL.createObjectURL(result);
        setPreview({ source, url });
      }).catch(() => {});
    }, { rootMargin: '100px' });
    if (box.current) observer.observe(box.current);
    return () => {
      observer.disconnect();
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [source]);
  return <span ref={box} className="library-preview">
    {preview?.source === source ? <img alt="" src={preview.url}/> : <FileText size={32} aria-hidden="true"/>}
  </span>;
}

export function LibraryItem({ name, layout, folder, preview, details, expanded, onOpen, onMenu, children }: {
  name: string;
  layout: LibraryLayout;
  folder?: boolean;
  preview?: Blob | string;
  details?: string;
  expanded: boolean;
  onOpen: () => void;
  onMenu: (x: number, y: number) => void;
  children?: ReactNode;
}) {
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  const Icon = folder ? Folder : FileText;
  return <li className="library-item">
    <button className="document" onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary) return;
      held.current = false;
      const { clientX, clientY } = event;
      timer.current = window.setTimeout(() => { held.current = true; onMenu(clientX, clientY); }, 600);
    }} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop} onContextMenu={event => {
      event.preventDefault();
      stop();
      held.current = true;
      onMenu(event.clientX, event.clientY);
    }} onClick={event => {
      if (!held.current || event.detail === 0) onOpen();
      held.current = false;
    }}>
      {layout === 'grid'
        ? preview ? <Thumbnail source={preview}/> : <span className="library-preview"><Icon size={42} aria-hidden="true"/></span>
        : <Icon size={22} aria-hidden="true"/>}
      <span className="library-item-label"><strong>{name}</strong>{details && <small>{details}</small>}</span>
    </button>
    <div className="library-item-actions">
      <button aria-label={t('documentActions', { name })} aria-haspopup="menu" aria-expanded={expanded} onClick={event => {
        const { left, bottom } = event.currentTarget.getBoundingClientRect();
        onMenu(left, bottom);
      }}><MoreVertical size={18}/></button>
      {children}
    </div>
  </li>;
}
