import type { Clip } from '../types';
import ClipCard from './ClipCard';

interface CardGridProps {
  clips: Clip[];
  onClickClip: (clip: Clip) => void;
  onDoubleClickClip: (clip: Clip) => void;
  onContextMenu: (clip: Clip, e: React.MouseEvent) => void;
}

export default function CardGrid({ clips, onClickClip, onDoubleClickClip, onContextMenu }: CardGridProps) {
  if (clips.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-nord-grey text-sm">
        No clips yet. Copy something to get started.
      </div>
    );
  }

  return (
    <div className="flex-1 grid grid-cols-3 gap-2.5 overflow-y-auto pr-1 content-start">
      {clips.map((clip) => (
        <ClipCard
          key={clip.id}
          clip={clip}
          onClick={() => onClickClip(clip)}
          onDoubleClick={() => onDoubleClickClip(clip)}
          onContextMenu={(e) => onContextMenu(clip, e)}
        />
      ))}
    </div>
  );
}
