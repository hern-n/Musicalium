import { ChoiceMenu } from '../../components/ChoiceMenu';
import { locale, t } from '../../i18n/i18n';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Button, Menu, MenuItem, PDFViewer, ToolbarItem, type ViewerConfig } from '@embedpdf/viewer-react';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize, Palette, Printer, Save } from 'lucide-react';
import { editTools, extraEditGroups, viewerConfig, viewerTheme } from './config';
import { putDocument, type DocumentRecord } from '../../storage/library';
import { isAndroid, overwritePdf, renamePdf, selectPdf } from '../../platform/files';
import { useDialogs } from '../../components/Dialogs';

type Viewer = Parameters<NonNullable<ViewerConfig['onReady']>>[0];
interface Props { theme: 'system' | 'light' | 'dark'; record: DocumentRecord; onExit: () => void; onSaved: () => void; }
export function Reader({ record, onExit, onSaved, theme }: Props) {
  const dialogs = useDialogs();
  const viewer = useRef<Viewer | null>(null);
  const viewerHost = useRef<{ shadowRoot: ShadowRoot | null } | null>(null);
  const current = useRef(record);
  const pending = useRef<Promise<void> | null>(null);
  const savedPage = useRef(record.lastPage);
  const dispose = useRef<(() => void) | null>(null);
  const [color, setColor] = useState('#000000');
  const syncingColor = useRef(false);
  const [name, setName] = useState(record.name);
  const externalOperation = useRef(false);
  const pointer = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const [status, setStatus] = useState('');
  const [performance, setPerformance] = useState(false);
  const [readerMode, setReaderMode] = useState<'view' | 'edit'>('view');
  const [ready, setReady] = useState(false);
  const wake = useRef<WakeLockSentinel | null>(null);
  const documents = useMemo(() => [{ id: record.id, name: record.name, src: record.working ?? record.original }], [record]);
  const onReady = useCallback((v: Viewer) => {
    viewer.current = v;
    const shadow = viewerHost.current?.shadowRoot;
    if (shadow && !shadow.querySelector('[data-musicalium-print-size]')) {
      const style = document.createElement('style');
      style.dataset.musicaliumPrintSize = '';
      style.textContent = '.w-96{width:min(38rem,calc(100vw - 2rem))!important;max-height:calc(100dvh - 2rem)!important}';
      shadow.append(style);
    }
    let unsubscribePage: (() => void) | undefined;
    let unsubscribeColor: (() => void) | undefined;
    const commands = v.tryGet('commands');
    const syncMode = () => setReaderMode(commands?.resolveCommand('mode:edit')?.active ? 'edit' : 'view');
    syncMode();
    const unsubscribeMode = commands?.onExecuted(({ commandId }) => {
      if (commandId === 'mode:edit' || commandId === 'mode:view') syncMode();
    });
    let prefetchTimer: number | undefined;
    let prefetchAbort: AbortController | undefined;
    const prefetch = () => {
      window.clearTimeout(prefetchTimer);
      prefetchAbort?.abort();
      const stage = v.tryGet('stage');
      const render = v.tryGet('render');
      if (!stage || !render || stage.getSettings().flow !== 'paged') return;
      prefetchTimer = window.setTimeout(() => {
        prefetchAbort = new AbortController();
        const page = stage.getCurrentPageIndex();
        for (const index of [page - 1, page + 1]) {
          if (index >= 0 && index < stage.getPageCount()) {
            for (const width of [320, 480, 640]) {
              void render.renderPage(index, { width, includeAnnotations: false, signal: prefetchAbort.signal }).catch(() => {});
            }
          }
        }
      }, 200);
    };
    let unsubscribeSettings: (() => void) | undefined;
    const opened = () => {
      const stage = v.tryGet('stage');
      if (!stage || !stage.getPageCount() || unsubscribePage) return;
      stage.goToPage(current.current.lastPage);
      unsubscribePage = stage.onPageChanged(({ pageIndex }) => {
        current.current = { ...current.current, lastPage: pageIndex };
        prefetch();
      });
      unsubscribeSettings = stage.onSettingsChanged(prefetch);
      prefetch();
      const tools = v.tryGet('annotation')?.tools;
      if (tools) unsubscribeColor = tools.onDefaultsChanged(({ toolId, defaults }) => {
        if (syncingColor.current) return;
        const color = toolId === 'free-text' || toolId === 'free-text-callout'
          ? defaults.fontColor : defaults.color;
        if (typeof color !== 'string') return;
        setColor(color);
        syncingColor.current = true;
        try {
          for (const tool of tools.list()) {
            const properties = tools.getDefaults(tool.id);
            const changes: Record<string, string> = {};
            if ('color' in properties) changes.color = color;
            if ('fontColor' in properties) changes.fontColor = color;
            if (Object.keys(changes).length) tools.updateDefaults(tool.id, changes);
          }
        } finally { syncingColor.current = false; }
      });
      setReady(true);
    };
    const unsubscribeOpened = v.documents.onOpened(opened);
    opened();
    dispose.current = () => { unsubscribeOpened(); unsubscribePage?.(); unsubscribeColor?.(); unsubscribeSettings?.(); unsubscribeMode?.(); window.clearTimeout(prefetchTimer); prefetchAbort?.abort(); };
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
        const bytes = await v.documents.download(record.id, { mode: 'rewrite' });
        if (!bytes) throw new Error(t('noDocument'));
        working = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      }
      const updated = { ...current.current, working, lastOpened: Date.now() };
      await putDocument(updated);
      savedPage.current = updated.lastPage;
      current.current = { ...updated, lastPage: current.current.lastPage };
      if (!externalOperation.current) setStatus(t('saved'));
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
      let destination = source;
      try {
        await overwritePdf(destination, working);
      } catch (error) {
        if (!isAndroid() || !String(error).includes('Permission Denial')) throw error;
        if (!await dialogs.confirm(t('reselectForWriting'), t('continue'))) return;
        const selected = await selectPdf();
        if (!selected?.source) return;
        const expected = await crypto.subtle.digest('SHA-256', await current.current.original.arrayBuffer());
        const actual = await crypto.subtle.digest('SHA-256', await selected.file.arrayBuffer());
        if (!new Uint8Array(expected).every((byte, index) => byte === new Uint8Array(actual)[index])) {
          throw new Error(t('differentOriginal'));
        }
        destination = selected.source;
        await overwritePdf(destination, working);
      }
      const updated = { ...current.current, source: destination, original: working, working: undefined };
      await putDocument(updated);
      current.current = updated;
      setStatus(t('originalSaved'));
      onSaved();
    } catch (error) { setStatus(t('saveFailed', { error: String(error) })); }
    finally { externalOperation.current = false; }
  }
  function changeColor(color: string) {
    setColor(color);
    const tools = viewer.current?.tryGet('annotation')?.tools;
    if (!tools) return;
    syncingColor.current = true;
    try {
    for (const tool of tools.list()) {
      const defaults = tools.getDefaults(tool.id);
      const changes: Record<string, string> = {};
      if ('color' in defaults) changes.color = color;
      if ('fontColor' in defaults) changes.fontColor = color;
      if (Object.keys(changes).length) tools.updateDefaults(tool.id, changes);
    }
    } finally { syncingColor.current = false; }
  }
  async function renameOriginal() {
    if (externalOperation.current) return;
    const value = (await dialogs.prompt(t('renamePdf'), current.current.name, t('saveName')))?.trim();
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
  function startTap(event: PointerEvent<HTMLDivElement>) {
    pointer.current = null;
    if (!performance || !event.isPrimary || event.button !== 0) return;
    if (event.nativeEvent.composedPath().some(target => target instanceof Element &&
      target.matches('button, input, select, [role="button"], [data-embedpdf-scrollbar]'))) return;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  }
  function moveTap(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (start?.id === event.pointerId &&
        Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) pointer.current = null;
  }
  function endTap(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    pointer.current = null;
    const stage = viewer.current?.tryGet('stage');
    const settings = stage?.getSettings();
    if (!performance || !start || start.id !== event.pointerId || settings?.layout !== 'horizontal' ||
        settings.flow !== 'paged' || settings.spread !== 'none' ||
        event.timeStamp - start.time > 250 ||
        Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const relative = (event.clientX - bounds.left) / bounds.width;
    if (relative < 0.3 || relative > 0.7) turnPage(relative < 0.3 ? 'previous' : 'next');
  }
  function turnPage(direction: 'previous' | 'next') {
    const stage = viewer.current?.tryGet('stage');
    if (!stage) return;
    const { flow, layout, spread } = stage.getSettings();
    if (performance && flow === 'paged' && layout === 'horizontal' && spread === 'none') {
      const viewpoint = stage.getViewpoint();
      const options = {
        behavior: 'instant' as const,
        viewpoint: { ...viewpoint, zoom: { level: stage.getZoomLevel() } },
      };
      if (direction === 'previous') stage.previousPage(options);
      else stage.nextPage(options);
      return;
    }
    void viewer.current?.commands.execute(direction === 'previous' ? 'page:previous' : 'page:next');
  }
  async function chooseColor() {
    const next = (await dialogs.prompt(t('globalColorHex'), color, t('applyColor')))?.trim();
    if (next === undefined) return;
    if (!/^#[0-9a-f]{6}$/i.test(next)) {
      setStatus(t('invalidColorHex'));
      return;
    }
    changeColor(next);
  }
  const colorControl = <button type="button" className="global-color" title={t('globalColor')}
    aria-label={t('globalColor')} onClick={() => void chooseColor()}>
    <Palette size={20} style={{ color }} aria-hidden="true"/>
  </button>;
  return <main className={'reader' + (performance ? ' performance' : '')}>
    {dialogs.dialog}
    <header className="reader-bar"><button onClick={close} title={t('backToLibrary')}><ArrowLeft size={20}/></button><div className="document-title-scroll">
      <button className="document-title" title={t('renamePdf')} onClick={renameOriginal}><span>{name}</span></button>
    </div><button disabled={!ready} aria-label={t('printPdf')} title={t('printPdf')} onClick={() => void viewer.current?.commands.execute('document:print')}><Printer size={20}/></button><button disabled={!ready} aria-label={t('saveOriginal')} title={t('saveOriginal')} onClick={saveOriginal}><Save size={20}/></button><button disabled={!ready} title={t('performanceMode')} onClick={() => setPerformance(p => !p)}><Maximize size={20}/></button></header>
    <div className="viewer" onPointerDownCapture={startTap} onPointerMoveCapture={moveTap} onPointerUpCapture={endTap}
      onPointerCancelCapture={() => { pointer.current = null; }}>
      <PDFViewer {...viewerConfig} elementRef={element => { viewerHost.current = element; }} locale={locale} theme={{ ...viewerTheme, preference: theme }} documents={documents} onReady={onReady} readOnly={performance} style={{ width: '100%', height: '100%' }}>
        <ToolbarItem id="reader-mode">
          <ChoiceMenu label={t('viewerMode')} value={readerMode}
            options={[{ value: 'view', label: t('viewMode') }, { value: 'edit', label: t('edit') }]}
            onChange={mode => { void viewer.current?.commands.execute(`mode:${mode}`).catch(() => {}); }}/>
        </ToolbarItem>
        <ToolbarItem id="global-color">{colorControl}</ToolbarItem>
        <ToolbarItem id="compact-edit-tools">
          <div className="compact-edit-tools" role="group" aria-label={t('edit')}>
            {editTools.map(tool => typeof tool === 'string'
              ? <Button key={tool} command={tool}/>
              : <span key={tool.custom}>{colorControl}</span>)}
            <Menu icon="dots" label={t('moreEditingTools')}>
              {extraEditGroups.flat().map(command => <MenuItem key={command} command={command}/>)}
            </Menu>
          </div>
        </ToolbarItem>
      </PDFViewer></div>
    {performance && <nav className="performance-controls"><button aria-label={t('previousPage')} onClick={() => turnPage('previous')}><ChevronLeft/></button><button onClick={() => setPerformance(false)}>{t('exitPerformance')}</button><button aria-label={t('nextPage')} onClick={() => turnPage('next')}><ChevronRight/></button></nav>}
    {status && !performance && <div role="status" className="status">{status}</div>}
  </main>;
}
