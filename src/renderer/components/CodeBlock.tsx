export default function CodeBlock({ code }: { code: string }) {
  const lines = code.split('\n').slice(0, 4).join('\n');
  return (
    <pre className="bg-nord-bg/60 rounded-lg p-3 text-[10.5px] font-mono leading-[1.65] text-nord-frost overflow-hidden max-h-[68px] border border-nord-surface/40">
      <code>{lines}</code>
    </pre>
  );
}
