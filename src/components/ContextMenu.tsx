import { useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { createPortal } from 'react-dom';
import type { LucideProps } from 'lucide-react';

export interface ContextAction {
  label: string;
  icon: ComponentType<LucideProps>;
  onSelect: () => void | Promise<void>;
  danger?: boolean;
  selected?: boolean;
  disabled?: boolean;
}

interface Props {
  label: string;
  x: number;
  y: number;
  actions: ContextAction[];
  onClose: () => void;
}

export function ContextMenu({ label, x, y, actions, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: Math.max(8, x), top: Math.max(8, y) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useLayoutEffect(() => {
    const bounds = menu.current?.getBoundingClientRect();
    if (!bounds) return;
    setPosition({
      left: Math.max(8, Math.min(x, window.innerWidth - bounds.width - 8)),
      top: Math.max(8, Math.min(y, window.innerHeight - bounds.height - 8)),
    });
  }, [x, y, actions.length, error]);
  useLayoutEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) onClose();
    }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') onClose(); }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, [onClose]);
  return createPortal(<div ref={menu} className="context-menu" role="menu" aria-label={label} style={{ left: position.left, top: position.top }}>
    {actions.map(action => {
      const Icon = action.icon;
      return <button key={action.label} role={action.selected === undefined ? "menuitem" : "menuitemradio"} aria-checked={action.selected} className={action.danger ? 'danger-action' : undefined} disabled={busy || action.disabled} onClick={() => {
        setBusy(true); setError('');
        void Promise.resolve().then(action.onSelect).then(onClose).catch(reason => setError(String(reason))).finally(() => setBusy(false));
      }}><Icon size={18} aria-hidden="true" visibility={action.selected === false ? "hidden" : undefined}/>{action.label}</button>;
    })}
    {error && <p role="alert">{error}</p>}
  </div>, document.body);
}
