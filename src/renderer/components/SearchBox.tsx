import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBoxProps {
  query: string;
  onChange: (q: string) => void;
  searching: boolean;
}

export default function SearchBox({ query, onChange, searching }: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        onChange('');
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onChange]);

  return (
    <div className="relative">
      <Search size={13} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-nord-grey/50" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search clips..."
        className="w-full bg-nord-surface/30 border border-nord-surface/50 rounded-lg py-2 pl-9 pr-8 text-[11px] text-nord-snow placeholder:text-nord-grey/40 focus:border-nord-frost/40 focus:bg-nord-surface/50 focus:outline-none transition-all"
      />
      {query && (
        <button onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-0.5 rounded hover:bg-white/5">
          <X size={13} className="text-nord-grey/50 hover:text-nord-muted" />
        </button>
      )}
    </div>
  );
}
