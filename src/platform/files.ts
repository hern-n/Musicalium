import { t } from '../i18n/i18n';
import { isTauri } from '@tauri-apps/api/core';
export async function selectPdf(): Promise<File | null> {
  if (isTauri()) {
    const [{ open }, { readFile }] = await Promise.all([import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs')]);
    const path = await open({ multiple: false, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (!path || Array.isArray(path)) return null;
    const bytes = await readFile(path);
    let name = path.split('/').pop() || t('defaultFilename');
    try { name = decodeURIComponent(name).split(/[:/]/).pop() || name; } catch { /* conserva nombre */ }
    if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf';
    return new File([new Uint8Array(bytes)], name, { type: 'application/pdf' });
  }
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'application/pdf,.pdf';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
export async function exportPdf(file: File): Promise<void> {
  if (isTauri()) {
    const [{ save }, { writeFile }] = await Promise.all([import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs')]);
    const path = await save({ defaultPath: file.name, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (!path) throw new DOMException(t('cancelled'), 'AbortError');
    await writeFile(path, new Uint8Array(await file.arrayBuffer()));
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = file.name; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
