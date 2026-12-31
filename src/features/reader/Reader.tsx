import { t } from '../../i18n/i18n';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PDFViewer, type ViewerConfig } from '@embedpdf/viewer-react';
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Download, Maximize, Save, ScrollText } from 'lucide-react';
import { viewerConfig } from './config';
import { putDocument, type DocumentRecord } from '../../storage/library';
import { exportPdf } from '../../platform/files';

type Viewer = Parameters<NonNullable<ViewerConfig['onReady']>>[0];
interface Props { record: DocumentRecord; onExit: () => void; onSaved: () => void; }
export function Reader({ record, onExit, onSaved }: Props) {
  const viewer = useRef<Viewer | null>(null);
  const current = useRef(record);
  const pending = useRef<Promise<void> | null>(null);
  const savedPage = useRef(record.lastPage);
  const dispose = useRef<(() => void) | null>(null);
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
    const id = window.setInterval(() => { if (!document.hidden) void saveDraft().catch(() => {}); }, 5000);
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
    try { await saveDraft(); await saveDraft(); onExit(); } catch { /* conserva abierta la vista */ }
  }
  async function saveCopy() {
    try {
      await pending.current;
      await saveDraft(true);
      const data = current.current.working ?? current.current.original;
      await exportPdf(new File([data], current.current.name.replace(/\.pdf$/i, '') + t('annotatedSuffix'), { type: 'application/pdf' }));
      setStatus(t('exported'));
    } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) setStatus(t('exportFailed')); }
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
    <header className="reader-bar"><button onClick={close} title={t('backToLibrary')}><ArrowLeft size={20}/></button><span className="document-title">{record.name}</span><button aria-label={t('verticalLayout')} title={t('verticalLayout')} aria-pressed={layout === 'vertical'} onClick={() => changeLayout('vertical')}><ScrollText size={20}/></button><button aria-label={t('horizontalLayout')} title={t('horizontalLayout')} aria-pressed={layout === 'horizontal'} onClick={() => changeLayout('horizontal')}><BookOpen size={20}/></button><button title={t('spreadLayout')} onClick={() => changeLayout('spread')}>2p</button><button disabled={!ready} title={t('saveDraft')} onClick={() => void saveDraft(true).catch(() => {})}><Save size={20}/></button><button disabled={!ready} title={t('exportCopy')} onClick={saveCopy}><Download size={20}/></button><button disabled={!ready} title={t('performanceMode')} onClick={() => setPerformance(p => !p)}><Maximize size={20}/></button></header>
    <div className="viewer"><PDFViewer {...viewerConfig} documents={documents} onReady={onReady} readOnly={performance} style={{ width: '100%', height: '100%' }} saveFile={async file => { await exportPdf(file); }} /></div>
    {performance && <nav className="performance-controls"><button aria-label={t('previousPage')} onClick={() => turnPage('previous')}><ChevronLeft/></button><button onClick={() => setPerformance(false)}>{t('exitPerformance')}</button><button aria-label={t('nextPage')} onClick={() => turnPage('next')}><ChevronRight/></button></nav>}
    {status && !performance && <div role="status" className="status">{status}</div>}
  </main>;
}
