import { Copy, Star, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  isPinned: boolean;
  onCopy: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export default function ContextMenu({ x, y, isPinned, onCopy, onTogglePin, onDelete, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('mousedown', handler);
    return () => window.removeEventListener('mousedown', handler);
  }, [onClose]);

  const items = [
    { icon: Copy, label: 'Copy', action: onCopy },
    { icon: Star, label: isPinned ? 'Unpin' : 'Pin', action: onTogglePin },
    { icon: Trash2, label: 'Delete', action: onDelete, danger: true },
  ];

  return (
    <div ref={ref} className="fixed bg-nord-surface border border-nord-grey/30 rounded-lg shadow-xl py-1 z-50 min-w-[140px]" style={{ left: x, top: y }}>
      {items.map(({ icon: Icon, label, action, danger }) => (
        <button
          key={label}
          onClick={() => { action(); onClose(); }}
          className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs cursor-pointer transition-colors ${
            danger ? 'text-nord-red hover:bg-nord-red/10' : 'text-nord-muted hover:bg-nord-bg'
          }`}
        >
          <Icon size={13} />
          {label}
        </button>
      ))}
    </div>
  );
}
