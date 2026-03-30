export default function StatusBar() {
  return (
    <div className="flex items-center gap-3 py-2 border-t border-nord-bg text-[11px] text-nord-grey">
      <span className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 bg-nord-green rounded-full shadow-[0_0_6px_rgba(163,190,140,0.5)]" />
        Monitoring
      </span>
      <span className="ml-auto">Ctrl+Shift+V to open</span>
    </div>
  );
}
