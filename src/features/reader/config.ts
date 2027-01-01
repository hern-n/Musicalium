import type { ViewerConfig } from '@embedpdf/viewer-react';
import { t } from '../../i18n/i18n';
export const viewerTheme = {
    accent: '#30312F',
    light: { background: '#EDECE8', surface: '#F7F6F2', canvas: '#D5D4D0', accent: '#30312F' },
    dark: { background: '#1B1C1B', surface: '#30312F', canvas: '#202120', accent: '#EDECE8' },
    tokens: { radius: '6px' },
  };
export const viewerConfig: ViewerConfig = {
  theme: { ...viewerTheme, preference: 'system' },
  features: { annotations: true, shapes: true, comments: false, stamps: false, signatures: false, forms: false, pages: false, attachments: false, redaction: false, measurement: false, 'documents.open': false },
  commands: [{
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
    stage: { layout: 'vertical', zoom: { mode: 'fit-width' } },
    actions: { openSequence: 'off', javascript: { enabled: false } },
  },
  openUri: () => { /* no abrir enlaces externos desde PDFs */ },
  layout: layout => {
    const annotate = layout.toJSON().bars?.annotate;
    const base = layout.tabs('never').remove('document:download', { from: 'document' });
    if (!annotate) return base;
    return base.removeBar('shapes')
      .addMenu('editing-more', [
        ['tool:circle', 'tool:arrow', 'tool:polygon', 'tool:polyline'],
        ['tool:underline', 'tool:squiggly', 'tool:insert-text', 'tool:replace-text', 'tool:callout'],
      ])
      .addBar('annotate', {
        ...annotate,
        mode: 'edit',
        titleKey: undefined,
        title: t('edit'),
        start: [
          { id: 'quick-shapes', items: ['tool:square', 'tool:line'], importance: 4 },
          { id: 'quick-notes', items: ['tool:note', 'tool:link'], importance: 3 },
          { id: 'quick-markup', items: ['tool:highlight', 'tool:strikeout'], importance: 3 },
          { id: 'quick-ink', items: ['tool:ink', 'tool:ink-highlight'], importance: 4 },
          { id: 'quick-text', items: ['panel:style', 'tool:free-text'], importance: 4 },
          { id: 'quick-history', items: ['history:undo', 'history:redo'], importance: 4 },
        ],
        center: [],
        end: [{ id: 'editing-more', items: ['menu:editing-more'], importance: 5 }],
      });
  },
};
