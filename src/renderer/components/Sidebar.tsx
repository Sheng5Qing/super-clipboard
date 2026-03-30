import { Clipboard, Search, Grid3X3, FileText, Code, Link, Image, Folder, Star, Settings } from 'lucide-react';
import type { Category } from '../types';

interface SidebarProps {
  activeCategory: Category | null;
  onCategoryChange: (cat: Category | null) => void;
  counts: Record<string, number>;
  totalCount: number;
}

const CATEGORIES: { key: Category; label: string; icon: React.ReactNode; colorClass: string }[] = [
  { key: 'text', label: 'Text', icon: <FileText size={16} />, colorClass: 'text-nord-green' },
  { key: 'code', label: 'Code', icon: <Code size={16} />, colorClass: 'text-nord-amber' },
  { key: 'link', label: 'Links', icon: <Link size={16} />, colorClass: 'text-nord-blue' },
  { key: 'image', label: 'Images', icon: <Image size={16} />, colorClass: 'text-nord-purple' },
  { key: 'file', label: 'Files', icon: <Folder size={16} />, colorClass: 'text-nord-grey' },
];

export default function Sidebar({ activeCategory, onCategoryChange, counts, totalCount }: SidebarProps) {
  return (
    <aside className="w-[180px] bg-nord-sidebar flex-shrink-0 flex flex-col gap-2 p-3">
      <div className="flex items-center gap-2 px-2 py-2">
        <div className="w-[22px] h-[22px] bg-gradient-to-br from-nord-frost to-nord-blue rounded-md flex items-center justify-center">
          <Clipboard size={13} className="text-white" />
        </div>
        <span className="text-[15px] font-bold tracking-tight">SuperClip</span>
      </div>

      <div className="flex items-center gap-2 mx-1 px-3 py-2 bg-nord-bg rounded-lg border border-nord-surface text-nord-grey text-xs cursor-pointer hover:border-nord-grey/50 transition-colors">
        <Search size={14} />
        <span>Search...</span>
        <kbd className="ml-auto text-[10px] bg-nord-surface px-1.5 py-0.5 rounded">Ctrl K</kbd>
      </div>

      <div className="mt-2 px-1">
        <div className="text-[10px] font-semibold text-nord-grey uppercase tracking-wider px-2 mb-1">Categories</div>
        <button
          onClick={() => onCategoryChange(null)}
          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
            activeCategory === null ? 'bg-nord-surface text-nord-snow' : 'text-nord-muted hover:bg-nord-bg'
          }`}
        >
          <Grid3X3 size={16} />
          All
          <span className={`ml-auto text-[11px] ${activeCategory === null ? 'text-nord-frost' : 'text-nord-grey'}`}>{totalCount}</span>
        </button>
        {CATEGORIES.map(({ key, label, icon, colorClass }) => (
          <button
            key={key}
            onClick={() => onCategoryChange(key)}
            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
              activeCategory === key ? 'bg-nord-surface text-nord-snow' : `${colorClass} hover:bg-nord-bg`
            }`}
          >
            {icon}
            {label}
            <span className={`ml-auto text-[11px] ${activeCategory === key ? 'text-nord-frost' : 'text-nord-grey'}`}>{counts[key] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mt-auto px-1">
        <button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-nord-muted hover:bg-nord-bg cursor-pointer transition-all">
          <Star size={16} /> Pinned
        </button>
        <button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-nord-muted hover:bg-nord-bg cursor-pointer transition-all">
          <Settings size={16} /> Settings
        </button>
      </div>
    </aside>
  );
}
