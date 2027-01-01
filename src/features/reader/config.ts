import { StageToken, type ViewerConfig } from '@embedpdf/viewer-react';
import { t } from '../../i18n/i18n';
export const viewerTheme = {
    accent: '#30312F',
    light: { background: '#EDECE8', surface: '#F7F6F2', canvas: '#D5D4D0', accent: '#30312F' },
    dark: { background: '#1B1C1B', surface: '#30312F', canvas: '#202120', accent: '#EDECE8' },
    tokens: { radius: '6px' },
  };
const editGroups = [
  { id: 'quick-shapes', items: ['tool:square', 'tool:line'], importance: 4 },
  { id: 'quick-notes', items: ['tool:note', 'tool:link'], importance: 3 },
  { id: 'quick-markup', items: ['tool:highlight', 'tool:strikeout'], importance: 3 },
  { id: 'quick-ink', items: ['tool:ink', 'tool:ink-highlight'], importance: 4 },
  { id: 'quick-text', items: [{ custom: 'global-color' }, 'tool:free-text'], importance: 4 },
  { id: 'quick-history', items: ['history:undo', 'history:redo'], importance: 4 },
] as const;
export const editTools = editGroups.flatMap(group => [...group.items] as (string | { custom: string })[]);
export const extraEditGroups = [
  ['tool:circle', 'tool:arrow', 'tool:polygon', 'tool:polyline'],
  ['tool:underline', 'tool:squiggly', 'tool:insert-text', 'tool:replace-text', 'tool:callout'],
];
export const viewerConfig: ViewerConfig = {
  theme: { ...viewerTheme, preference: 'system' },
  features: { annotations: true, shapes: true, comments: false, stamps: false, signatures: false, forms: false, pages: false, attachments: false, redaction: false, measurement: false, 'documents.open': false },
  commands: [{
    id: 'view:paged-horizontal',
    get label() { return t('pagedLayout'); },
    icon: 'pageByPage',
    run: context => context.tryGet(StageToken)?.updateSettings({ flow: 'paged', layout: 'horizontal', spread: 'none' }),
    active: context => {
      const settings = context.tryGet(StageToken)?.getSettings();
      return settings?.flow === 'paged' && settings.layout === 'horizontal' && settings.spread === 'none';
    },
    enabled: context => context.tryGet(StageToken) != null,
  }, {
    id: 'menu:editing-more',
    get label() { return t('moreEditingTools'); },
    icon: 'dots',
    menu: 'editing-more',
  }],
  plugins: {
    annotation: {
      tools: [
        { id: 'square', defaults: { color: '#000000' } },
        { id: 'circle', defaults: { color: '#000000' } },
        { id: 'line', defaults: { color: '#000000' } },
        { id: 'arrow', extends: 'line', defaults: { color: '#000000', lineEndings: { start: 'none', end: 'open-arrow' } } },
        { id: 'polygon', defaults: { color: '#000000' } },
        { id: 'polyline', defaults: { color: '#000000' } },
        { id: 'note', defaults: { color: '#000000' } },
        { id: 'highlight', defaults: { color: '#000000' } },
        { id: 'strikeout', defaults: { color: '#000000' } },
        { id: 'underline', defaults: { color: '#000000' } },
        { id: 'squiggly', defaults: { color: '#000000' } },
        { id: 'ink', defaults: { color: '#000000' } },
        { id: 'ink-highlight', defaults: { color: '#000000' } },
        { id: 'free-text', defaults: { color: '#000000', fontColor: '#000000' } },
        { id: 'free-text-callout', defaults: { color: '#000000', fontColor: '#000000' } },
        { id: 'insert-text', defaults: { color: '#000000' } },
        { id: 'replace-text', defaults: { color: '#000000' } },
      ],
    },
    render: { fullPage: { quantize: [320, 480, 640] } },
    stage: { layout: 'vertical', zoom: { mode: 'fit-width' } },
    actions: { openSequence: 'off', javascript: { enabled: false } },
  },
  openUri: () => { /* no abrir enlaces externos desde PDFs */ },
  layout: (layout, environment) => {
    const annotate = layout.toJSON().bars?.annotate;
    let base = layout.tabs('never').remove('menu:document', { from: 'main' }).remove('view:fullscreen', { from: 'view' });
    if (environment.size === 'compact') {
      const main = base.toJSON().bars?.main;
      if (main) base = base.addBar('main', { ...main, center: [{ items: [{ custom: 'reader-mode' }], importance: 5 }] });
    }
    if (!annotate) return base;
    return base.addMenu('view', [
      { titleKey: 'commands.spread.group', items: ['view:single-page', 'view:two-pages', 'view:cover-page'] },
      { titleKey: 'commands.scroll.group', items: ['view:scroll-vertical', 'view:scroll-horizontal', 'view:paged-horizontal'] },
      { titleKey: 'commands.rotate.group', items: ['view:rotate-clockwise', 'view:rotate-counterclockwise'] },
    ]).removeBar('shapes')
      .addMenu('editing-more', extraEditGroups)
      .addBar('annotate', {
        ...annotate,
        mode: 'edit',
        titleKey: undefined,
        title: t('edit'),
        start: environment.size === 'compact'
          ? [{ items: [{ custom: 'compact-edit-tools', grow: true }], importance: 5 }]
          : editGroups,
        center: [],
        end: environment.size === 'compact' ? [] : [{ id: 'editing-more', items: ['menu:editing-more'], importance: 5 }],
      });
  },
};
