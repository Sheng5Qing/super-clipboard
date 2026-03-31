interface ToolbarProps {
  title: string;
  count: number;
}

export default function Toolbar({ title, count }: ToolbarProps) {
  return (
    <div className="flex items-center gap-3 py-1 px-0.5">
      <h2 className="text-[13px] font-semibold text-nord-snow tracking-tight">{title}</h2>
      <span className="text-[10px] text-nord-grey/60 tabular-nums">{count} items</span>
    </div>
  );
}
