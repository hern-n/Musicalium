import { t, locale } from '../../i18n/i18n';
import { FileText, FolderOpen, Trash2 } from 'lucide-react';
import type { DocumentRecord } from '../../storage/library';
interface Props { records: DocumentRecord[]; onOpen: (record: DocumentRecord) => void; onImport: () => void; onRemove: (id: string) => void; }
export function Library({ records, onOpen, onImport, onRemove }: Props) {
  return <main className="library">
    <section className="welcome"><img src="./logo.png" alt="" /><h1>{t('welcome')}</h1><p>{t('welcomeDescription')}</p><button className="primary" onClick={onImport}><FolderOpen size={19}/> {t('openPdf')}</button></section>
    <section className="recent"><h2>{t('documents')}</h2>{records.length === 0 ? <p>{t('emptyLibrary')}</p> : <ul>{records.map(record => <li key={record.id}><button className="document" onClick={() => onOpen(record)}><FileText size={23}/><span><strong>{record.name}</strong><small>{(record.original.size / 1024 / 1024).toFixed(1)} MB · {new Date(record.lastOpened).toLocaleDateString(locale)}</small></span></button><button aria-label={t('removeDocumentNamed', { name: record.name })} title={t('removeDocument')} onClick={() => onRemove(record.id)}><Trash2 size={18}/></button></li>)}</ul>}</section>
  </main>;
}
