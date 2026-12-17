const EXAMPLES: [string, string][] = [
  ["Headings", "# Heading\n## Subheading"],
  ["Unordered list", "* First item\n* Second item"],
  ["Ordered list", "1. First item\n2. Second item"],
  ["Link", "[Text](URL)"],
  ["Image", "![Alt text](URL)"],
  ["Code block", "~~~\nCode block\n~~~"],
];

export default function MarkdownHelp() {
  return (
    <details className="rounded-lg border bg-white p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Formatting help for article text</summary>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {EXAMPLES.map(([name, code]) => (
          <div key={name}>
            <p className="text-xs font-semibold">{name}</p>
            <pre className="mt-1 whitespace-pre-wrap rounded bg-slate-800 p-2 text-xs text-slate-100">{code}</pre>
          </div>
        ))}
      </div>
    </details>
  );
}
