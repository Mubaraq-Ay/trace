import { diffLines, type Comparison } from "../lib/git/changes";

const lineStyle = {
  context: { marker: " ", className: "text-muted", label: "Unchanged" },
  removed: { marker: "−", className: "bg-red-500/10 text-ink", label: "Removed" },
  added: { marker: "+", className: "bg-highlight text-accent", label: "Added" },
};

export function VisualDiff({ comparison }: { comparison: Comparison }) {
  return (
    <section className="mt-3 min-w-0 space-y-2" aria-label="Visual diff">
      <p className="text-sm wrap-anywhere text-muted"><strong>{comparison.from}</strong> → <strong>{comparison.to}</strong></p>
      {comparison.files.length === 0 && <p className="text-sm text-muted">No differences between these snapshots.</p>}
      {comparison.files.map((file) => (
        <details open key={file.path} className="overflow-hidden rounded-md border border-line">
          <summary className="cursor-pointer bg-panel px-3 py-2 text-sm">
            <code>{file.path}</code> <span className="text-xs text-muted">· {file.before === undefined ? "Added" : file.after === undefined ? "Deleted" : "Modified"}</span>
          </summary>
          <ul className="max-h-64 overflow-auto border-t border-line bg-terminal font-mono text-xs" tabIndex={0} aria-label={file.path + " line changes"}>
            {diffLines(file).map((line, index) => {
              const style = lineStyle[line.kind];
              return (
                <li key={index} className={"grid grid-cols-[1rem_minmax(0,1fr)] gap-1 px-2 py-0.5 " + style.className}>
                  <span aria-hidden="true">{style.marker}</span>
                  <span className="wrap-anywhere whitespace-pre-wrap">
                    <span className="sr-only">{style.label}: </span>{line.text.replace(/\n$/, "")}
                    {line.kind !== "context" && !line.text.endsWith("\n") && <span className="ml-2 text-muted">[no final newline]</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </section>
  );
}
