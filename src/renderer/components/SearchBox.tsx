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
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-nord-grey" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search clips..."
        className="w-full bg-nord-bg border border-nord-surface rounded-lg py-2 pl-9 pr-8 text-xs text-nord-snow placeholder:text-nord-grey focus:border-nord-frost focus:outline-none transition-colors"
      />
      {query && (
        <button onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer">
          <X size={14} className="text-nord-grey hover:text-nord-muted" />
        </button>
      )}
    </div>
  );
}
