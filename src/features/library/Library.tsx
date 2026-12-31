import { FileText, FolderOpen, Trash2 } from 'lucide-react';
import type { DocumentRecord } from '../../storage/library';
interface Props { records: DocumentRecord[]; onOpen: (record: DocumentRecord) => void; onImport: () => void; onRemove: (id: string) => void; }
export function Library({ records, onOpen, onImport, onRemove }: Props) {
  return <main className="library">
    <section className="welcome"><img src="./logo.png" alt="" /><h1>Tu música, tu papel.</h1><p>Lee, estudia y anota tus partituras. Todo en tu dispositivo.</p><button className="primary" onClick={onImport}><FolderOpen size={19}/> Abrir PDF</button></section>
    <section className="recent"><h2>Documentos</h2>{records.length === 0 ? <p>Aún no has abierto ningún documento.</p> : <ul>{records.map(record => <li key={record.id}><button className="document" onClick={() => onOpen(record)}><FileText size={23}/><span><strong>{record.name}</strong><small>{(record.original.size / 1024 / 1024).toFixed(1)} MB · {new Date(record.lastOpened).toLocaleDateString('es')}</small></span></button><button aria-label={'Quitar de la biblioteca: ' + record.name} title="Quitar de la biblioteca" onClick={() => onRemove(record.id)}><Trash2 size={18}/></button></li>)}</ul>}</section>
  </main>;
}
