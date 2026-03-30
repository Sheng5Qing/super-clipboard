import { useMemo, useCallback, useState } from 'react';
import Sidebar from './components/Sidebar';
import SearchBox from './components/SearchBox';
import Toolbar from './components/Toolbar';
import CardGrid from './components/CardGrid';
import StatusBar from './components/StatusBar';
import DetailModal from './components/DetailModal';
import ContextMenu from './components/ContextMenu';
import { useClips } from './hooks/useClips';
import { useSearch } from './hooks/useSearch';
import type { Clip } from './types';

const CATEGORY_LABELS: Record<string, string> = {
  text: 'Text', code: 'Code', link: 'Links', image: 'Images', file: 'Files',
};

export default function App() {
  const { clips, category, setCategory, deleteClip, togglePin } = useClips();
  const { query, setQuery, results, searching } = useSearch();
  const [detailClip, setDetailClip] = useState<Clip | null>(null);
  const [contextMenu, setContextMenu] = useState<{ clip: Clip; x: number; y: number } | null>(null);

  const displayClips = results ?? clips;

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of clips) map[c.category] = (map[c.category] ?? 0) + 1;
    return map;
  }, [clips]);

  const title = query ? `Search: "${query}"` : category ? CATEGORY_LABELS[category] ?? 'Clips' : 'All Clips';

  const handleClick = useCallback((clip: Clip) => {
    navigator.clipboard.writeText(clip.content);
  }, []);

  const handleDoubleClick = useCallback((clip: Clip) => {
    setDetailClip(clip);
  }, []);

  const handleContextMenu = useCallback((clip: Clip, e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ clip, x: e.clientX, y: e.clientY });
  }, []);

  return (
    <div className="flex h-screen bg-nord-bg text-nord-snow">
      <Sidebar activeCategory={category} onCategoryChange={setCategory} counts={counts} totalCount={clips.length} />
      <main className="flex-1 flex flex-col p-3 min-w-0 gap-2">
        <SearchBox query={query} onChange={setQuery} searching={searching} />
        <Toolbar title={title} count={displayClips.length} />
        <CardGrid clips={displayClips} onClickClip={handleClick} onDoubleClickClip={handleDoubleClick} onContextMenu={handleContextMenu} />
        <StatusBar />
      </main>

      {detailClip && (
        <DetailModal clip={detailClip} onClose={() => setDetailClip(null)} onTogglePin={() => { togglePin(detailClip.id); setDetailClip(null); }} />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x} y={contextMenu.y} isPinned={contextMenu.clip.is_pinned}
          onCopy={() => navigator.clipboard.writeText(contextMenu.clip.content)}
          onTogglePin={() => togglePin(contextMenu.clip.id)}
          onDelete={() => deleteClip(contextMenu.clip.id)}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
