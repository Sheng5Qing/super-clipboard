import { Grid3X3, FileText, Code, Link, Image, Folder, Star, Palette } from 'lucide-react';
import type { Category } from '../types';
import type { ThemeId } from '../hooks/useTheme';
import { THEME_LIST } from '../hooks/useTheme';

interface SidebarProps {
  activeCategory: Category | null;
  onCategoryChange: (cat: Category | null) => void;
  pinnedOnly: boolean;
  onPinnedToggle: () => void;
  counts: Record<string, number>;
  totalCount: number;
  themeId: ThemeId;
  onThemeChange: (id: ThemeId) => void;
}

const CATEGORIES: { key: Category; label: string; icon: typeof FileText; color: string; dotColor: string }[] = [
  { key: 'text',  label: 'Text',   icon: FileText, color: 'text-nord-green',  dotColor: 'bg-nord-green' },
  { key: 'code',  label: 'Code',   icon: Code,     color: 'text-nord-amber',  dotColor: 'bg-nord-amber' },
  { key: 'link',  label: 'Links',  icon: Link,     color: 'text-nord-blue',   dotColor: 'bg-nord-blue' },
  { key: 'image', label: 'Images', icon: Image,    color: 'text-nord-purple', dotColor: 'bg-nord-purple' },
  { key: 'file',  label: 'Files',  icon: Folder,   color: 'text-nord-grey',   dotColor: 'bg-nord-grey' },
];

export default function Sidebar({ activeCategory, onCategoryChange, pinnedOnly, onPinnedToggle, counts, totalCount, themeId, onThemeChange }: SidebarProps) {
  return (
    <aside className="w-52 bg-nord-sidebar flex flex-col border-r border-nord-surface/50 shrink-0">
      {/* Categories */}
      <div className="px-2 mt-1">
        <div className="text-[9px] font-bold text-nord-grey/60 uppercase tracking-[0.15em] px-3 mb-1.5">Categories</div>

        <button
          onClick={() => onCategoryChange(null)}
          className={`w-full flex items-center gap-2.5 px-3 py-[7px] rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
            activeCategory === null
              ? 'bg-nord-frost/10 text-nord-frost'
              : 'text-nord-muted/80 hover:bg-white/[0.03] hover:text-nord-muted'
          }`}
        >
          <Grid3X3 size={15} strokeWidth={1.8} />
          All
          <span className={`ml-auto text-[10px] tabular-nums ${activeCategory === null ? 'text-nord-frost/80' : 'text-nord-grey/60'}`}>
            {totalCount}
          </span>
        </button>

        {CATEGORIES.map(({ key, label, icon: Icon, color, dotColor }) => (
          <button
            key={key}
            onClick={() => onCategoryChange(key)}
            className={`w-full flex items-center gap-2.5 px-3 py-[7px] rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
              activeCategory === key
                ? 'bg-white/[0.06] text-nord-snow'
                : 'text-nord-muted/70 hover:bg-white/[0.03] hover:text-nord-muted'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${dotColor} ${activeCategory === key ? 'shadow-sm' : 'opacity-60'}`} />
            {label}
            <span className={`ml-auto text-[10px] tabular-nums ${activeCategory === key ? 'text-nord-muted' : 'text-nord-grey/50'}`}>
              {counts[key] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Bottom actions */}
      <div className="mt-auto px-2 pb-3 flex flex-col gap-0.5">
        <div className="border-t border-nord-surface/40 mb-2" />
        <button
          onClick={onPinnedToggle}
          className={`w-full flex items-center gap-2.5 px-3 py-[7px] rounded-lg text-[12px] transition-all cursor-pointer ${
            pinnedOnly
              ? 'bg-nord-frost/10 text-nord-frost'
              : 'text-nord-muted/60 hover:bg-white/[0.03] hover:text-nord-muted'
          }`}
        >
          <Star size={14} strokeWidth={1.8} />
          Pinned
        </button>

        {/* Theme switcher */}
        <div className="px-3 py-1.5">
          <div className="flex items-center gap-2 text-[10px] text-nord-grey/50 mb-1.5">
            <Palette size={12} strokeWidth={1.8} />
            Theme
          </div>
          <div className="flex gap-1">
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                onClick={() => onThemeChange(t.id)}
                className={`flex-1 text-[9px] py-1 rounded-md transition-all cursor-pointer ${
                  themeId === t.id
                    ? 'bg-nord-frost/15 text-nord-frost border border-nord-frost/30'
                    : 'bg-white/[0.03] text-nord-grey/50 border border-transparent hover:bg-white/[0.06]'
                }`}
              >
                {t.label.split(' ').pop()}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
