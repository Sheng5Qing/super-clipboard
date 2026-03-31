import { useState, useEffect, useCallback } from 'react';
import type { Clip, Category } from '../types';

export function useClips() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await window.api.getClips(category ?? undefined, pinnedOnly || undefined);
    setClips(result);
    setLoading(false);
  }, [category, pinnedOnly]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const unsub = window.api.onNewClip((clip) => {
      setClips(prev => [clip, ...prev]);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = window.api.onClipUpdated((clip) => {
      setClips(prev => prev.map(c => c.id === clip.id ? clip : c));
    });
    return unsub;
  }, []);

  const deleteClip = async (id: number) => {
    await window.api.deleteClip(id);
    setClips(prev => prev.filter(c => c.id !== id));
  };

  const togglePin = async (id: number) => {
    const updated = await window.api.togglePin(id);
    setClips(prev => prev.map(c => c.id === updated.id ? updated : c));
  };

  return { clips, category, setCategory, pinnedOnly, setPinnedOnly, loading, deleteClip, togglePin, refresh };
}
