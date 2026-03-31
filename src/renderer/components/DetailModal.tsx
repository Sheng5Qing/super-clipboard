import { X, Copy, Star, Check } from 'lucide-react';
import { useState } from 'react';
import type { Clip } from '../types';
import ImagePreview from './ImagePreview';

interface DetailModalProps {
  clip: Clip;
  onClose: () => void;
  onTogglePin: () => void;
}

export default function DetailModal({ clip, onClose, onTogglePin }: DetailModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await window.api.pauseMonitor();
    await navigator.clipboard.writeText(clip.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-nord-surface border border-nord-surface2/50 rounded-2xl w-[560px] max-h-[75vh] flex flex-col overflow-hidden shadow-2xl shadow-black/40" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-nord-bg/50">
          <span className="text-[12px] font-semibold text-nord-muted">{clip.category.toUpperCase()}</span>
          <div className="flex gap-1">
            <button onClick={onTogglePin} className="p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
              <Star size={14} strokeWidth={1.8} className={clip.is_pinned ? 'text-nord-amber fill-nord-amber' : 'text-nord-grey/50'} />
            </button>
            <button onClick={handleCopy} className="p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
              {copied ? <Check size={14} className="text-nord-green" /> : <Copy size={14} strokeWidth={1.8} className="text-nord-grey/50" />}
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
              <X size={14} strokeWidth={1.8} className="text-nord-grey/50" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {clip.category === 'code' ? (
            <pre className="bg-nord-bg/80 rounded-xl p-4 text-[11px] font-mono text-nord-frost leading-relaxed whitespace-pre-wrap break-all border border-nord-surface/50">{clip.content}</pre>
          ) : clip.category === 'image' && clip.image_path ? (
            <div className="space-y-3">
              <div className="rounded-xl overflow-hidden border border-nord-surface/50">
                <ImagePreview filePath={clip.image_path} className="max-w-full max-h-[400px]" />
              </div>
              {clip.ocr_text && (
                <div className="bg-nord-bg/60 rounded-xl p-4 text-[11px] text-nord-muted/80 border border-nord-surface/40">
                  <div className="text-[9px] text-nord-purple/60 font-bold uppercase tracking-wider mb-2">OCR Result</div>
                  {clip.ocr_text}
                </div>
              )}
            </div>
          ) : (
            <div className="text-[13px] text-nord-muted leading-relaxed whitespace-pre-wrap break-all">{clip.content}</div>
          )}

          {clip.keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-nord-bg/50">
              {clip.keywords.map((kw) => (
                <span key={kw} className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.04] text-nord-muted/60 border border-white/[0.04]">{kw}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
