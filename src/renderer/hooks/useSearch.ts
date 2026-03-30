import { useState, useEffect, useRef } from 'react';
import type { Clip } from '../types';

export function useSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Clip[] | null>(null);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    setSearching(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      const r = await window.api.searchClips(query);
      setResults(r);
      setSearching(false);
    }, 200);
    return () => clearTimeout(timerRef.current);
  }, [query]);

  return { query, setQuery, results, searching };
}
