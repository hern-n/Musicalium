import { t } from '../i18n/i18n';
export interface DocumentRecord {
  id: string;
  name: string;
  original: Blob;
  source?: string;
  working?: Blob;
  createdAt: number;
  lastOpened: number;
  lastPage: number;
}
const DB = 'musicalium-library';
const STORE = 'documents';
const connection = (() => {
  let db: Promise<IDBDatabase> | undefined;
  return () => db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { db = undefined; reject(request.error); };
  });
})();
async function transact<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await connection();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error ?? req.error);
    tx.onabort = () => reject(tx.error ?? new Error(t('transactionAborted')));
  });
}
export async function listDocuments(): Promise<DocumentRecord[]> {
  const records = await transact<DocumentRecord[]>('readonly', s => s.getAll());
  return records.sort((a, b) => b.lastOpened - a.lastOpened);
}
export const putDocument = (record: DocumentRecord) => transact('readwrite', s => s.put(record));
export const removeDocument = (id: string) => transact('readwrite', s => s.delete(id));
export async function importDocument(file: File, source?: string): Promise<DocumentRecord> {
  const head = await file.slice(0, 1024).text();
  if (!head.includes('%PDF-')) throw new Error(t('invalidPdf'));
  const now = Date.now();
  const doc = { id: crypto.randomUUID(), name: file.name, original: file, source, createdAt: now, lastOpened: now, lastPage: 0 };
  await putDocument(doc);
  return doc;
}
