import { Minus, Square, X, Clipboard } from 'lucide-react';

export default function TitleBar() {
  return (
    <div className="h-10 bg-nord-sidebar flex items-center border-b border-nord-surface/50 shrink-0"
         style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
      <div className="flex items-center gap-2.5 px-4">
        <div className="w-5 h-5 bg-gradient-to-br from-nord-frost to-nord-frost2 rounded-[5px] flex items-center justify-center shadow-sm">
          <Clipboard size={11} className="text-white" />
        </div>
        <span className="text-xs font-semibold text-nord-muted tracking-wide">SuperClip</span>
      </div>

      <div className="ml-auto flex h-full" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <button
          onClick={() => window.api.minimizeWindow()}
          className="w-12 h-full flex items-center justify-center hover:bg-white/5 text-nord-grey hover:text-nord-muted transition-colors cursor-pointer"
        >
          <Minus size={15} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => window.api.maximizeWindow()}
          className="w-12 h-full flex items-center justify-center hover:bg-white/5 text-nord-grey hover:text-nord-muted transition-colors cursor-pointer"
        >
          <Square size={11} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => window.api.closeWindow()}
          className="w-12 h-full flex items-center justify-center hover:bg-nord-red/80 text-nord-grey hover:text-white transition-colors cursor-pointer"
        >
          <X size={15} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
