import { t } from '../../i18n/i18n';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { PDFViewer, type ViewerConfig } from '@embedpdf/viewer-react';
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Maximize, Save, ScrollText } from 'lucide-react';
import { viewerConfig, viewerTheme } from './config';
import { putDocument, type DocumentRecord } from '../../storage/library';
import { overwritePdf, renamePdf } from '../../platform/files';

type Viewer = Parameters<NonNullable<ViewerConfig['onReady']>>[0];
interface Props { theme: 'system' | 'light' | 'dark'; record: DocumentRecord; onExit: () => void; onSaved: () => void; }
export function Reader({ record, onExit, onSaved, theme }: Props) {
  const viewer = useRef<Viewer | null>(null);
  const current = useRef(record);
  const pending = useRef<Promise<void> | null>(null);
  const savedPage = useRef(record.lastPage);
  const dispose = useRef<(() => void) | null>(null);
  const [name, setName] = useState(record.name);
  const externalOperation = useRef(false);
  const pointer = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const tap = useRef<{ x: number; y: number; time: number } | null>(null);
  const [status, setStatus] = useState('');
  const [performance, setPerformance] = useState(false);
  const [ready, setReady] = useState(false);
  const [layout, setLayout] = useState<'vertical' | 'horizontal' | 'spread'>('vertical');
  const wake = useRef<WakeLockSentinel | null>(null);
  const documents = useMemo(() => [{ id: record.id, name: record.name, src: record.working ?? record.original }], [record]);
  const onReady = useCallback((v: Viewer) => {
    viewer.current = v;
    let unsubscribePage: (() => void) | undefined;
    const opened = () => {
      const stage = v.tryGet('stage');
      if (!stage || !stage.getPageCount() || unsubscribePage) return;
      stage.goToPage(current.current.lastPage);
      unsubscribePage = stage.onPageChanged(({ pageIndex }) => {
        current.current = { ...current.current, lastPage: pageIndex };
      });
      setReady(true);
    };
    const unsubscribeOpened = v.documents.onOpened(opened);
    opened();
    dispose.current = () => { unsubscribeOpened(); unsubscribePage?.(); };
  }, []);
  useEffect(() => () => dispose.current?.(), []);
  const saveDraft = useCallback(async (force = false) => {
    const v = viewer.current;
    if (!v || !ready || pending.current) return pending.current;
    const dirty = Boolean(v.documents.get()?.hasUnsavedChanges);
    if (!force && !dirty && savedPage.current === current.current.lastPage) return;
    pending.current = (async () => {
      let working = current.current.working;
      if (force || dirty) {
        const bytes = await v.documents.download(record.id);
        if (!bytes) throw new Error(t('noDocument'));
        working = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      }
      const updated = { ...current.current, working, lastOpened: Date.now() };
      await putDocument(updated);
      savedPage.current = updated.lastPage;
      current.current = { ...updated, lastPage: current.current.lastPage };
      setStatus(t('saved'));
      onSaved();
    })().catch(error => { setStatus(t('saveFailed', { error: String(error) })); throw error; }).finally(() => { pending.current = null; });
    return pending.current;
  }, [record.id, onSaved, ready]);
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => { if (!document.hidden && !externalOperation.current) void saveDraft().catch(() => {}); }, 5000);
    return () => window.clearInterval(id);
  }, [ready, saveDraft]);
  useEffect(() => {
    if (!performance || !('wakeLock' in navigator)) return;
    let active = true;
    const lock = async () => { try { const sentinel = await navigator.wakeLock.request('screen'); if (active) wake.current = sentinel; else await sentinel.release(); } catch { /* no bloquea la lectura */ } };
    void lock();
    const visibility = () => { if (!document.hidden && (!wake.current || wake.current.released)) void lock(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { active = false; document.removeEventListener('visibilitychange', visibility); void wake.current?.release(); wake.current = null; };
  }, [performance]);
  async function close() {
    if (externalOperation.current) return;
    try { await saveDraft(); await saveDraft(); onExit(); } catch { /* conserva abierta la vista */ }
  }
  async function saveOriginal() {
    if (externalOperation.current) return;
    externalOperation.current = true;
    try {
      await pending.current;
      await saveDraft(true);
      const { source, working } = current.current;
      if (!source || !working) throw new Error(t('sourceUnavailable'));
      if (!confirm(t('confirmOverwrite'))) return;
      await overwritePdf(source, working);
      const updated = { ...current.current, original: working, working: undefined };
      await putDocument(updated);
      current.current = updated;
      setStatus(t('originalSaved'));
      onSaved();
    } catch (error) { setStatus(t('saveFailed', { error: String(error) })); }
    finally { externalOperation.current = false; }
  }
  async function renameOriginal() {
    if (externalOperation.current) return;
    const value = prompt(t('renamePdf'), current.current.name)?.trim();
    if (!value || /[/\\\u0000-\u001f]/.test(value)) return;
    const nextName = /\.pdf$/i.test(value) ? value : value + '.pdf';
    if (nextName === current.current.name) return;
    externalOperation.current = true;
    try {
      await pending.current;
      const { source } = current.current;
      if (!source) throw new Error(t('sourceUnavailable'));
      const renamed = await renamePdf(source, nextName);
      const updated = { ...current.current, source: renamed.uri, name: renamed.name ?? nextName };
      await putDocument(updated);
      current.current = updated;
      setName(updated.name);
      onSaved();
    } catch (error) { setStatus(t('saveFailed', { error: String(error) })); }
    finally { externalOperation.current = false; }
  }
  function isPageTap(event: PointerEvent<HTMLDivElement>) {
    return event.nativeEvent.composedPath().some(target => target instanceof HTMLElement && target.style.touchAction === 'none' &&
      target.classList.contains('h-full') && target.classList.contains('w-full'));
  }
  function startTap(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !isPageTap(event)) {
      pointer.current = null;
      tap.current = null;
      return;
    }
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  }
  function endTap(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    pointer.current = null;
    const stage = viewer.current?.tryGet('stage');
    if (!start || start.id !== event.pointerId || layout !== 'horizontal' ||
        stage?.getZoomMode() !== 'fit-page' ||
        !['pan', 'pointer'].includes(viewer.current?.tryGet('interaction')?.getActiveToolId() ?? '') || event.timeStamp - start.time > 250 ||
        Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) {
      tap.current = null;
      return;
    }
    const previous = tap.current;
    tap.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!previous || event.timeStamp - previous.time > 300 ||
        Math.hypot(event.clientX - previous.x, event.clientY - previous.y) > 35) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const relative = (event.clientX - bounds.left) / bounds.width;
    if (relative < 0.3 || relative > 0.7) {
      tap.current = null;
      event.stopPropagation();
      turnPage(relative < 0.3 ? 'previous' : 'next');
    }
  }
  function changeLayout(mode: 'vertical' | 'horizontal' | 'spread') {
    setLayout(mode);
    viewer.current?.get('stage').updateSettings({ layout: mode === 'vertical' ? 'vertical' : 'horizontal', spread: mode === 'spread' ? 'odd' : 'none', zoom: { mode: mode === 'vertical' ? 'fit-width' : 'fit-page' } });
  }
  function turnPage(direction: 'previous' | 'next') {
    const command = direction === 'previous' ? 'page:previous' : 'page:next';
    viewer.current?.commands.execute(command);
  }
  return <main className={'reader' + (performance ? ' performance' : '')}>
    <header className="reader-bar"><button onClick={close} title={t('backToLibrary')}><ArrowLeft size={20}/></button><button className="document-title" title={t('renamePdf')} onClick={renameOriginal}>{name}</button><button aria-label={t('verticalLayout')} title={t('verticalLayout')} aria-pressed={layout === 'vertical'} onClick={() => changeLayout('vertical')}><ScrollText size={20}/></button><button aria-label={t('horizontalLayout')} title={t('horizontalLayout')} aria-pressed={layout === 'horizontal'} onClick={() => changeLayout('horizontal')}><BookOpen size={20}/></button><button title={t('spreadLayout')} onClick={() => changeLayout('spread')}>2p</button><button disabled={!ready} aria-label={t('saveOriginal')} title={t('saveOriginal')} onClick={saveOriginal}><Save size={20}/></button><button disabled={!ready} title={t('performanceMode')} onClick={() => setPerformance(p => !p)}><Maximize size={20}/></button></header>
    <div className="viewer" onPointerDownCapture={startTap} onPointerUpCapture={endTap}
      onPointerCancelCapture={() => { pointer.current = null; tap.current = null; }}>
      <PDFViewer {...viewerConfig} theme={{ ...viewerTheme, preference: theme }} documents={documents} onReady={onReady} readOnly={performance} style={{ width: '100%', height: '100%' }} /></div>
    {performance && <nav className="performance-controls"><button aria-label={t('previousPage')} onClick={() => turnPage('previous')}><ChevronLeft/></button><button onClick={() => setPerformance(false)}>{t('exitPerformance')}</button><button aria-label={t('nextPage')} onClick={() => turnPage('next')}><ChevronRight/></button></nav>}
    {status && !performance && <div role="status" className="status">{status}</div>}
  </main>;
}
