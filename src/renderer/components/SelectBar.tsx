import { X, Copy, Trash2, Star } from 'lucide-react';

interface SelectBarProps {
  count: number;
  onCopy: () => void;
  onDelete: () => void;
  onPin: () => void;
  onClear: () => void;
}

export default function SelectBar({ count, onCopy, onDelete, onPin, onClear }: SelectBarProps) {
  if (count === 0) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-nord-frost/10 border border-nord-frost/20 rounded-xl">
      <span className="text-[11px] font-semibold text-nord-frost tabular-nums">{count} selected</span>

      <div className="ml-auto flex items-center gap-1">
        <button onClick={onCopy} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] text-nord-muted hover:bg-white/[0.06] cursor-pointer transition-colors">
          <Copy size={12} strokeWidth={1.8} /> Copy
        </button>
        <button onClick={onPin} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] text-nord-muted hover:bg-white/[0.06] cursor-pointer transition-colors">
          <Star size={12} strokeWidth={1.8} /> Pin
        </button>
        <button onClick={onDelete} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] text-nord-red/80 hover:bg-nord-red/10 cursor-pointer transition-colors">
          <Trash2 size={12} strokeWidth={1.8} /> Delete
        </button>
        <div className="w-px h-4 bg-nord-surface mx-1" />
        <button onClick={onClear} className="p-1 rounded-lg hover:bg-white/[0.06] cursor-pointer transition-colors">
          <X size={14} strokeWidth={1.8} className="text-nord-grey/60" />
        </button>
      </div>
    </div>
  );
}
