import { Code, Link, Image, FileText, Folder, Star, ExternalLink, Check } from 'lucide-react';
import type { Clip } from '../types';
import CodeBlock from './CodeBlock';
import ImagePreview from './ImagePreview';

const CAT = {
  text:  { icon: FileText, color: 'text-nord-green',  dot: 'bg-nord-green' },
  code:  { icon: Code,     color: 'text-nord-amber',  dot: 'bg-nord-amber' },
  link:  { icon: Link,     color: 'text-nord-blue',   dot: 'bg-nord-blue' },
  image: { icon: Image,    color: 'text-nord-purple',  dot: 'bg-nord-purple' },
  file:  { icon: Folder,   color: 'text-nord-grey',   dot: 'bg-nord-grey' },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

interface ClipCardProps {
  clip: Clip;
  selected?: boolean;
  onClick: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export default function ClipCard({ clip, selected, onClick, onDoubleClick, onContextMenu }: ClipCardProps) {
  const cat = CAT[clip.category];

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      className={`group relative rounded-xl p-3.5 cursor-pointer transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.35)] ${
        selected
          ? 'bg-nord-frost/10 border-2 border-nord-frost/40'
          : 'bg-nord-surface/40 hover:bg-nord-surface/70 border border-nord-surface/60 hover:border-nord-surface2/80'
      }`}
    >
      {/* Selection checkbox (visible on hover or when selected) */}
      <div className={`absolute top-2 left-2 w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all ${
        selected
          ? 'bg-nord-frost border-nord-frost opacity-100'
          : 'border-nord-grey/30 opacity-0 group-hover:opacity-60 hover:!opacity-100 bg-nord-bg/50'
      }`}>
        {selected && <Check size={10} strokeWidth={3} className="text-white" />}
      </div>

      {/* Pin badge */}
      {clip.is_pinned && (
        <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-nord-amber rounded-full flex items-center justify-center shadow-sm">
          <Star size={10} className="text-nord-bg fill-nord-bg" />
        </div>
      )}

      {/* Header: dot + type + time */}
      <div className="flex items-center gap-2 mb-2.5">
        <span className={`w-1.5 h-1.5 rounded-full ${cat.dot}`} />
        <span className={`text-[10px] font-semibold uppercase tracking-wider ${cat.color}`}>
          {clip.category}
        </span>
        {clip.sub_type && clip.category === 'code' && (
          <span className="text-[9px] px-1.5 py-px rounded-full bg-nord-surface text-nord-muted/80 font-medium">{clip.sub_type}</span>
        )}
        <span className="text-[10px] text-nord-grey/50 ml-auto tabular-nums">{timeAgo(clip.created_at)}</span>
      </div>

      {/* Body */}
      {clip.category === 'code' && <CodeBlock code={clip.content} />}

      {clip.category === 'link' && (
        <div className="space-y-1.5">
          <div className="text-[11px] text-nord-frost break-all leading-relaxed line-clamp-2">{clip.content}</div>
          {clip.sub_type && (
            <div className="flex items-center gap-1 text-[10px] text-nord-grey/60">
              <ExternalLink size={10} />
              {clip.sub_type}
            </div>
          )}
        </div>
      )}

      {clip.category === 'image' && (
        <div className="space-y-2">
          <div className="bg-nord-bg/50 rounded-lg h-28 flex items-center justify-center border border-nord-surface/40 overflow-hidden">
            {clip.image_path ? (
              <ImagePreview filePath={clip.image_path} className="max-h-full max-w-full object-cover" />
            ) : (
              <Image size={18} className="text-nord-grey/30" />
            )}
          </div>
          {clip.ocr_text && (
            <div className="text-[10px] text-nord-grey/70 bg-nord-bg/40 px-2 py-1.5 rounded-md truncate border border-nord-surface/30">
              <span className="text-nord-purple/60 font-medium">OCR</span> {clip.ocr_text.slice(0, 50)}
            </div>
          )}
        </div>
      )}

      {clip.category === 'text' && (
        <div className="text-[11.5px] text-nord-muted/80 leading-[1.6] line-clamp-3">{clip.content}</div>
      )}

      {clip.category === 'file' && (
        <div className="text-[10.5px] font-mono text-nord-muted/70 break-all leading-relaxed">{clip.content}</div>
      )}

      {/* Tags */}
      {clip.keywords.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2.5">
          {clip.keywords.slice(0, 3).map((kw) => (
            <span key={kw} className="text-[9px] px-1.5 py-0.5 rounded-md bg-white/[0.04] text-nord-muted/60 font-medium border border-white/[0.04]">
              {kw}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
