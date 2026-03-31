import { useMemo, useCallback, useState } from 'react';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import SearchBox from './components/SearchBox';
import Toolbar from './components/Toolbar';
import CardGrid from './components/CardGrid';
import SelectBar from './components/SelectBar';
import StatusBar from './components/StatusBar';
import DetailModal from './components/DetailModal';
import ContextMenu from './components/ContextMenu';
import ImageZoom from './components/ImageZoom';
import { useClips } from './hooks/useClips';
import { useSearch } from './hooks/useSearch';
import { useTheme } from './hooks/useTheme';
import type { Clip } from './types';

const LABELS: Record<string, string> = {
  text: 'Text', code: 'Code', link: 'Links', image: 'Images', file: 'Files',
};

export default function App() {
  const { clips, category, setCategory, pinnedOnly, setPinnedOnly, deleteClip, togglePin } = useClips();
  const { query, setQuery, results, searching } = useSearch();
  const { themeId, setThemeId } = useTheme();
  const [detailClip, setDetailClip] = useState<Clip | null>(null);
  const [ctx, setCtx] = useState<{ clip: Clip; x: number; y: number } | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  const displayClips = results ?? clips;

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of clips) m[c.category] = (m[c.category] ?? 0) + 1;
    return m;
  }, [clips]);

  const title = query ? `Search: "${query}"` : category ? LABELS[category] ?? 'Clips' : 'All Clips';

  // Click: Ctrl/Shift for multi-select, plain click to copy
  const handleClick = useCallback(async (clip: Clip, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Toggle selection
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.has(clip.id) ? next.delete(clip.id) : next.add(clip.id);
        return next;
      });
    } else if (selectedIds.size > 0) {
      // If there are selections and plain click, clear selection and select this one
      setSelectedIds(new Set([clip.id]));
    } else if (clip.category === 'image' && clip.image_path) {
      // Image: zoom
      setZoomImage(clip.image_path);
    } else {
      // Plain click: copy
      await window.api.pauseMonitor();
      await navigator.clipboard.writeText(clip.content);
    }
  }, [selectedIds.size]);

  // Batch operations
  const batchCopy = useCallback(async () => {
    const selected = displayClips.filter(c => selectedIds.has(c.id));
    const text = selected.map(c => c.content).join('\n---\n');
    await window.api.pauseMonitor();
    await navigator.clipboard.writeText(text);
    setSelectedIds(new Set());
  }, [displayClips, selectedIds]);

  const batchDelete = useCallback(async () => {
    for (const id of selectedIds) await deleteClip(id);
    setSelectedIds(new Set());
  }, [selectedIds, deleteClip]);

  const batchPin = useCallback(async () => {
    for (const id of selectedIds) await togglePin(id);
    setSelectedIds(new Set());
  }, [selectedIds, togglePin]);

  return (
    <div className="flex flex-col h-screen bg-nord-bg text-nord-snow">
      <TitleBar />
      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeCategory={category} onCategoryChange={setCategory}
          pinnedOnly={pinnedOnly} onPinnedToggle={() => setPinnedOnly(p => !p)}
          counts={counts} totalCount={clips.length}
          themeId={themeId} onThemeChange={setThemeId}
        />
        <main className="flex-1 flex flex-col py-3 px-4 min-w-0 gap-2">
          <SearchBox query={query} onChange={setQuery} searching={searching} />
          <Toolbar title={title} count={displayClips.length} />
          <SelectBar
            count={selectedIds.size}
            onCopy={batchCopy}
            onDelete={batchDelete}
            onPin={batchPin}
            onClear={() => setSelectedIds(new Set())}
          />
          <CardGrid
            clips={displayClips}
            selectedIds={selectedIds}
            onClickClip={handleClick}
            onDoubleClickClip={(clip) => setDetailClip(clip)}
            onContextMenu={(clip, e) => { e.preventDefault(); setCtx({ clip, x: e.clientX, y: e.clientY }); }}
          />
          <StatusBar />
        </main>
      </div>

      {detailClip && (
        <DetailModal clip={detailClip} onClose={() => setDetailClip(null)} onTogglePin={() => { togglePin(detailClip.id); setDetailClip(null); }} />
      )}

      {ctx && (
        <ContextMenu
          x={ctx.x} y={ctx.y} isPinned={ctx.clip.is_pinned}
          onCopy={async () => { await window.api.pauseMonitor(); await navigator.clipboard.writeText(ctx.clip.content); }}
          onTogglePin={() => togglePin(ctx.clip.id)}
          onDelete={() => deleteClip(ctx.clip.id)}
          onClose={() => setCtx(null)}
        />
      )}

      {zoomImage && (
        <ImageZoom filePath={zoomImage} onClose={() => setZoomImage(null)} />
      )}
    </div>
  );
}
