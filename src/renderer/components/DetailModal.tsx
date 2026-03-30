import { X, Copy, Star } from 'lucide-react';
import type { Clip } from '../types';

interface DetailModalProps {
  clip: Clip;
  onClose: () => void;
  onTogglePin: () => void;
}

export default function DetailModal({ clip, onClose, onTogglePin }: DetailModalProps) {
  const handleCopy = async () => {
    await navigator.clipboard.writeText(clip.content);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-nord-surface rounded-xl w-[600px] max-h-[80vh] flex flex-col overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-nord-bg">
          <span className="text-sm font-semibold">{clip.category.toUpperCase()} — Detail</span>
          <div className="flex gap-2">
            <button onClick={onTogglePin} className="p-1.5 rounded hover:bg-nord-bg cursor-pointer transition-colors">
              <Star size={14} className={clip.is_pinned ? 'text-nord-amber fill-nord-amber' : 'text-nord-grey'} />
            </button>
            <button onClick={handleCopy} className="p-1.5 rounded hover:bg-nord-bg cursor-pointer transition-colors">
              <Copy size={14} className="text-nord-grey" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-nord-bg cursor-pointer transition-colors">
              <X size={14} className="text-nord-grey" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {clip.category === 'code' ? (
            <pre className="bg-nord-bg rounded-lg p-4 text-xs font-mono text-nord-frost leading-relaxed whitespace-pre-wrap break-all">{clip.content}</pre>
          ) : clip.category === 'image' && clip.image_path ? (
            <div>
              <img src={`file://${clip.image_path}`} alt="" className="max-w-full rounded-lg" />
              {clip.ocr_text && (
                <div className="mt-3 bg-nord-bg rounded-lg p-3 text-xs text-nord-muted">
                  <div className="text-[10px] text-nord-grey font-semibold uppercase mb-1">OCR Result</div>
                  {clip.ocr_text}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-nord-muted leading-relaxed whitespace-pre-wrap break-all">{clip.content}</div>
          )}
          {clip.keywords.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {clip.keywords.map((kw) => (
                <span key={kw} className="text-[10px] px-2 py-0.5 rounded bg-nord-grey/20 text-nord-muted">{kw}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
