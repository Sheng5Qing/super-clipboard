export default function CodeBlock({ code }: { code: string }) {
  const lines = code.split('\n').slice(0, 5).join('\n');
  return (
    <pre className="bg-[#272C3A] rounded-md p-2.5 text-[11px] font-mono leading-relaxed text-nord-frost overflow-hidden max-h-[72px]">
      <code>{lines}</code>
    </pre>
  );
}
