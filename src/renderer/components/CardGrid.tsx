import { ClipboardList } from 'lucide-react';
import type { Clip } from '../types';
import ClipCard from './ClipCard';

interface CardGridProps {
  clips: Clip[];
  selectedIds: Set<number>;
  onClickClip: (clip: Clip, e: React.MouseEvent) => void;
  onDoubleClickClip: (clip: Clip) => void;
  onContextMenu: (clip: Clip, e: React.MouseEvent) => void;
}

export default function CardGrid({ clips, selectedIds, onClickClip, onDoubleClickClip, onContextMenu }: CardGridProps) {
  if (clips.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-nord-grey/40">
        <ClipboardList size={36} strokeWidth={1.2} />
        <div className="text-[12px]">No clips yet</div>
        <div className="text-[10px] text-nord-grey/25">Copy something to get started</div>
      </div>
    );
  }

  return (
    <div className="flex-1 grid grid-cols-3 gap-2.5 overflow-y-auto pr-1 content-start auto-rows-min">
      {clips.map((clip) => (
        <ClipCard
          key={clip.id}
          clip={clip}
          selected={selectedIds.has(clip.id)}
          onClick={(e) => onClickClip(clip, e)}
          onDoubleClick={() => onDoubleClickClip(clip)}
          onContextMenu={(e) => onContextMenu(clip, e)}
        />
      ))}
    </div>
  );
}
