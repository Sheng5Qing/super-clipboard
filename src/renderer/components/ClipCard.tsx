import { Code, Link, Image, FileText, Folder, Star } from 'lucide-react';
import type { Clip } from '../types';
import CodeBlock from './CodeBlock';

const CATEGORY_CONFIG = {
  text:  { icon: FileText, colorClass: 'text-nord-green' },
  code:  { icon: Code,     colorClass: 'text-nord-amber' },
  link:  { icon: Link,     colorClass: 'text-nord-blue' },
  image: { icon: Image,    colorClass: 'text-nord-purple' },
  file:  { icon: Folder,   colorClass: 'text-nord-grey' },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

interface ClipCardProps {
  clip: Clip;
  onClick: () => void;
  onDoubleClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export default function ClipCard({ clip, onClick, onDoubleClick, onContextMenu }: ClipCardProps) {
  const config = CATEGORY_CONFIG[clip.category];
  const Icon = config.icon;

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      className="group bg-nord-bg border border-nord-surface rounded-xl p-3.5 cursor-pointer transition-all duration-200 hover:border-nord-grey/50 hover:bg-nord-surface/50 hover:-translate-y-px hover:shadow-lg hover:shadow-black/20 relative"
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Star size={12} className={clip.is_pinned ? 'text-nord-amber fill-nord-amber' : 'text-nord-grey'} />
      </div>

      <div className="flex items-center gap-1.5 mb-2.5">
        <span className={`flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider ${config.colorClass}`}>
          <Icon size={13} />
          {clip.category}
        </span>
        <span className="text-[10px] text-nord-grey ml-auto">{timeAgo(clip.created_at)}</span>
      </div>

      {clip.category === 'code' && <CodeBlock code={clip.content} />}

      {clip.category === 'link' && (
        <div>
          <div className="text-nord-frost text-[11.5px] break-all leading-relaxed">{clip.content}</div>
          {clip.sub_type && <div className="text-[10px] text-nord-grey mt-1">{clip.sub_type}</div>}
        </div>
      )}

      {clip.category === 'image' && (
        <div>
          <div className="bg-[#272C3A] rounded-md h-[70px] flex items-center justify-center border border-nord-surface mb-2">
            {clip.image_path ? (
              <img src={`file://${clip.image_path}`} alt="" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-nord-grey text-[10px]">Image</span>
            )}
          </div>
          {clip.ocr_text && (
            <div className="text-[10px] text-nord-grey bg-[#272C3A] px-2 py-1 rounded truncate">
              OCR: {clip.ocr_text.slice(0, 60)}
            </div>
          )}
        </div>
      )}

      {clip.category === 'text' && (
        <div className="text-xs text-nord-muted leading-relaxed max-h-[60px] overflow-hidden">{clip.content}</div>
      )}

      {clip.category === 'file' && (
        <div className="text-[11px] font-mono text-nord-muted break-all">{clip.content}</div>
      )}

      {clip.keywords.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {clip.sub_type && clip.category === 'code' && (
            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-nord-green/10 text-nord-green font-medium">{clip.sub_type}</span>
          )}
          {clip.keywords.map((kw) => (
            <span key={kw} className="text-[9.5px] px-1.5 py-0.5 rounded bg-nord-grey/20 text-nord-muted font-medium">{kw}</span>
          ))}
        </div>
      )}
    </div>
  );
}
