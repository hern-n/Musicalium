import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { ContextMenu } from './ContextMenu';

interface Choice<T extends string> {
  value: T;
  label: string;
}

export function ChoiceMenu<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly Choice<T>[];
  onChange: (value: T) => void;
}) {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const selected = options.find(option => option.value === value);
  return <>
    <button className="choice-menu-trigger" type="button" aria-label={`${label}: ${selected?.label ?? value}`}
      aria-haspopup="menu" aria-expanded={Boolean(anchor)} onClick={event => {
        const { left, bottom } = event.currentTarget.getBoundingClientRect();
        setAnchor({ x: left, y: bottom });
      }}>
      {selected?.label}<ChevronDown size={16} aria-hidden="true"/>
    </button>
    {anchor && <ContextMenu label={label} {...anchor} onClose={() => setAnchor(null)}
      actions={options.map(option => ({
        label: option.label,
        icon: Check,
        selected: option.value === value,
        onSelect: () => onChange(option.value),
      }))}/>}
  </>;
}
