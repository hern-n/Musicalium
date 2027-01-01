import { useEffect, useId, useRef, useState } from 'react';
import { t } from '../i18n/i18n';

type DialogRequest = {
  title: string;
  message?: string;
  value?: string;
  acceptLabel: string;
};

export function useDialogs() {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  const pending = useRef<((value: string | null) => void) | null>(null);
  useEffect(() => () => pending.current?.(null), []);

  function open(next: Omit<DialogRequest, 'resolve'>): Promise<string | null> {
    pending.current?.(null);
    return new Promise(resolve => {
      pending.current = resolve;
      setRequest(next);
    });
  }
  const prompt = (title: string, value: string, acceptLabel: string) => open({ title, value, acceptLabel });
  async function confirm(message: string, acceptLabel: string) {
    return (await open({ title: t('confirmAction'), message, acceptLabel })) === 'true';
  }
  function close(value: string | null) {
    const resolve = pending.current;
    pending.current = null;
    setRequest(null);
    resolve?.(value);
  }

  const titleId = useId();
  const [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setValue(request?.value ?? '');
    if (request?.value !== undefined) requestAnimationFrame(() => input.current?.focus());
  }, [request]);
  useEffect(() => {
    if (!request) return;
    const dismiss = (event: KeyboardEvent) => { if (event.key === 'Escape') close(null); };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [request]);

  const dialog = request && <div className="app-dialog-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) close(null); }}>
    <form className="app-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={event => { event.preventDefault(); close(request.value === undefined ? 'true' : value); }}>
      <h2 id={titleId}>{request.title}</h2>
      {request.message && <p>{request.message}</p>}
      {request.value !== undefined && <input ref={input} value={value} onChange={event => setValue(event.target.value)} />}
      <div className="app-dialog-actions">
        <button type="button" onClick={() => close(null)}>{t('cancel')}</button>
        <button type="submit" className="primary">{request.acceptLabel}</button>
      </div>
    </form>
  </div>;
  return { dialog, prompt, confirm };
}
