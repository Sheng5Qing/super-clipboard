import { SlidersHorizontal, Grid3X3, Trash2 } from 'lucide-react';

interface ToolbarProps {
  title: string;
  count: number;
}

export default function Toolbar({ title, count }: ToolbarProps) {
  return (
    <div className="flex items-center gap-2.5 py-1">
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-[11px] text-nord-grey">{count} items</span>
      <div className="ml-auto flex gap-1">
        {[SlidersHorizontal, Grid3X3, Trash2].map((Icon, i) => (
          <button key={i} className="w-[30px] h-[30px] rounded-md border border-nord-surface flex items-center justify-center hover:bg-nord-bg cursor-pointer transition-colors">
            <Icon size={14} className="text-nord-grey" />
          </button>
        ))}
      </div>
    </div>
  );
}
