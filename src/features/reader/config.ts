import type { ViewerConfig } from '@embedpdf/viewer-react';
import { locale, t } from '../../i18n/i18n';
export const viewerTheme = {
    accent: '#30312F',
    light: { background: '#EDECE8', surface: '#F7F6F2', canvas: '#D5D4D0', accent: '#30312F' },
    dark: { background: '#1B1C1B', surface: '#30312F', canvas: '#202120', accent: '#EDECE8' },
    tokens: { radius: '6px' },
  };
export const viewerConfig: ViewerConfig = {
  locale,
  theme: { ...viewerTheme, preference: 'system' },
  features: { annotations: true, shapes: true, comments: false, stamps: false, signatures: false, forms: false, pages: false, attachments: false, redaction: false, measurement: false, 'documents.open': false },
  plugins: {
    stage: { layout: 'vertical', zoom: { mode: 'fit-width' } },
    actions: { openSequence: 'off', javascript: { enabled: false } },
  },
  openUri: () => { /* no abrir enlaces externos desde PDFs */ },
  layout: layout => {
    const { annotate, shapes } = layout.toJSON().bars ?? {};
    const base = layout.tabs('never').remove('document:download', { from: 'document' });
    if (!annotate || !shapes) return base;
    return base.removeBar('shapes').addBar('annotate', {
      ...annotate,
      mode: 'edit',
      titleKey: undefined,
      title: t('edit'),
      center: [...(shapes.center?.slice(0, -2) ?? []), ...(annotate.center ?? [])],
    });
  },
};
