export default function StatusBar() {
  return (
    <div className="flex items-center gap-3 py-2 px-0.5 border-t border-nord-surface/30 text-[10px] text-nord-grey/50">
      <span className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-nord-green/40" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-nord-green/80" />
        </span>
        Monitoring
      </span>
      <span className="ml-auto font-mono text-[9px]">Ctrl+Shift+V</span>
    </div>
  );
}
