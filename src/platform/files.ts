import { t } from '../i18n/i18n';
import { invoke, isTauri } from '@tauri-apps/api/core';
export const isAndroid = () => isTauri() && /Android/i.test(navigator.userAgent);
type PdfSource = { uri: string; name?: string; data?: string; tree?: string; cancelled?: boolean; needsFolder?: boolean };
export const androidPdf = (operation: string, args: Record<string, string> = {}) =>
  invoke<PdfSource>('android_pdf', { operation, args });
export interface SelectedPdf { file: File; source?: string }
async function readAndroidPdf(operation: 'incoming' | 'pick'): Promise<SelectedPdf | null> {
  const result = await androidPdf(operation);
  if (!result.uri || !result.data) return null;
  const bytes = Uint8Array.from(atob(result.data), character => character.charCodeAt(0));
  return { file: new File([bytes], result.name || t('defaultFilename'), { type: 'application/pdf' }), source: result.uri };
}
export const incomingPdf = () => readAndroidPdf('incoming');
export interface FolderEntry { id: string; uri: string; name: string; folder: boolean; mime: string }
export interface FolderReference { tree: string; name: string; uri: string }
export async function selectFolder(): Promise<FolderReference | null> {
  const result = await invoke<Partial<FolderReference>>('android_pdf', { operation: 'pickFolder', args: {} });
  return result.tree && result.uri ? { tree: result.tree, uri: result.uri, name: result.name || t('folder') } : null;
}
export async function listFolder(tree: string, parent?: string): Promise<FolderEntry[]> {
  const result = await invoke<{ entries: FolderEntry[] }>('android_pdf', { operation: 'listFolder', args: { uri: tree, ...(parent ? { name: parent } : {}) } });
  return result.entries.sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name));
}
export async function openFolderDocument(uri: string): Promise<SelectedPdf> {
  const result = await androidPdf('readDocument', { uri });
  if (!result.data) throw new Error(t('invalidPdf'));
  const bytes = Uint8Array.from(atob(result.data), character => character.charCodeAt(0));
  return { file: new File([bytes], result.name || t('defaultFilename'), { type: 'application/pdf' }), source: uri };
}
export async function renamePdf(source: string, name: string) {
  if (isAndroid()) return androidPdf('rename', { uri: source, name });
  const { rename } = await import('@tauri-apps/plugin-fs');
  const target = source.replace(/[^/\\]+$/, () => name);
  await rename(source, target);
  return { uri: target, name };
}
export async function deleteOriginalPdf(source: string) {
  if (!isAndroid()) throw new Error(t('originalActionUnavailable'));
  const result = await androidPdf('deleteOriginal', { uri: source });
  if (result.cancelled) throw new DOMException(t('cancelled'), 'AbortError');
}
export async function copyOriginalPdf(source: string) {
  if (!isAndroid()) throw new Error(t('originalActionUnavailable'));
  const result = await androidPdf('copyOriginal', { uri: source });
  if (result.needsFolder) {
    await androidPdf('copyWithFolderPicker', { uri: source, name: t('selectOriginalFolder') });
  }
  if (result.cancelled) throw new DOMException(t('cancelled'), 'AbortError');
}
export async function moveOriginalPdf(source: string, targetTree: string) {
  if (!isAndroid()) throw new Error(t('originalActionUnavailable'));
  const result = await androidPdf('moveOriginal', { uri: source, name: targetTree });
  if (result.cancelled) throw new DOMException(t('cancelled'), 'AbortError');
  return result;
}
export async function openExternalFile(source: string) {
  await androidPdf('openExternalFile', { uri: source });
}
export async function sharePdf(source?: string) {
  if (!source) throw new Error(t('sourceUnavailable'));
  await androidPdf('sharePdf', { uri: source });
}
export async function openInFileExplorer(source: string, folder = false) {
  if (!isAndroid()) throw new Error(t('originalActionUnavailable'));
  await androidPdf('openInExplorer', { uri: source, name: String(folder) });
}
export async function overwritePdf(source: string, data: Blob) {
  const bytes = new Uint8Array(await data.arrayBuffer());
  if (isAndroid()) {
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 16384) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
    }
    await androidPdf('overwrite', { uri: source, data: btoa(binary) });
  } else {
    const { writeFile } = await import('@tauri-apps/plugin-fs');
    await writeFile(source, bytes);
  }
}
export async function selectPdf(): Promise<SelectedPdf | null> {
  if (isAndroid()) return readAndroidPdf('pick');
  if (isTauri()) {
    const [{ open }, { readFile }] = await Promise.all([import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs')]);
    const path = await open({ multiple: false, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (!path || Array.isArray(path)) return null;
    const bytes = await readFile(path);
    let name = path.split('/').pop() || t('defaultFilename');
    try { name = decodeURIComponent(name).split(/[:/]/).pop() || name; } catch { /* conserva nombre */ }
    if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf';
    return { file: new File([new Uint8Array(bytes)], name, { type: 'application/pdf' }), source: path };
  }
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'application/pdf,.pdf';
    input.onchange = () => resolve(input.files?.[0] ? { file: input.files[0] } : null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
