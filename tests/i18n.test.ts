import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveLocale, translate } from '../src/i18n/i18n.ts';
import { es } from '../src/i18n/es.ts';
import { en } from '../src/i18n/en.ts';

test('selects supported languages and falls back to Spanish', () => {
  assert.equal(resolveLocale('en-US'), 'en');
  assert.equal(resolveLocale('es-ES'), 'es');
  assert.equal(resolveLocale('fr'), 'es');
});
test('catalogs have matching keys and interpolation placeholders', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  for (const key of Object.keys(es) as Array<keyof typeof es>) {
    assert.deepEqual((en[key].match(/\{\w+\}/g) ?? []).sort(), (es[key].match(/\{\w+\}/g) ?? []).sort());
  }
  assert.equal(translate('en', 'removeDocumentNamed', { name: 'score.pdf' }), 'Remove from library: score.pdf');
  assert.equal(translate('es', 'openPdf'), 'Abrir PDF');
});
