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
    { icon: Copy, label: 'Copy', action: onCopy, cls: 'text-nord-muted/80 hover:bg-white/[0.06]' },
    { icon: Star, label: isPinned ? 'Unpin' : 'Pin', action: onTogglePin, cls: 'text-nord-muted/80 hover:bg-white/[0.06]' },
    { icon: Trash2, label: 'Delete', action: onDelete, cls: 'text-nord-red/80 hover:bg-nord-red/10' },
  ];

  return (
    <div ref={ref} className="fixed bg-nord-surface border border-nord-surface2/60 rounded-xl shadow-2xl shadow-black/40 py-1.5 z-50 min-w-[150px] backdrop-blur-sm" style={{ left: x, top: y }}>
      {items.map(({ icon: Icon, label, action, cls }, i) => (
        <div key={label}>
          {i === items.length - 1 && <div className="border-t border-nord-bg/50 my-1" />}
          <button
            onClick={() => { action(); onClose(); }}
            className={`w-full flex items-center gap-2.5 px-3.5 py-[6px] text-[11px] cursor-pointer transition-colors ${cls}`}
          >
            <Icon size={13} strokeWidth={1.8} />
            {label}
          </button>
        </div>
      ))}
    </div>
  );
}
