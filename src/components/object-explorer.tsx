import type { RepositoryState } from "../lib/git/repository";

type FollowObject = (id: string) => void;

function ObjectPointer({ id, label, follow }: { id: string; label: string; follow: FollowObject }) {
  return (
    <button type="button" className="cursor-pointer text-left text-accent underline decoration-accent/50 underline-offset-2 hover:decoration-accent" onClick={() => follow(id)}>
      {label} <code>{id.slice(0, 7)}</code>
    </button>
  );
}

export function ObjectExplorer({ repository, trail, onFollow, onBack }: {
  repository: RepositoryState;
  trail: string[];
  onFollow: FollowObject;
  onBack: () => void;
}) {
  const ids = Object.keys(repository.objects);
  const selectedId = trail.at(-1);
  const selected = selectedId ? repository.objects[selectedId] : undefined;

  return (
    <div className="mt-3 space-y-3">
      {selectedId && (
        <section className="min-w-0 rounded-md border border-line bg-terminal p-3" aria-label="Selected Git object">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold">{selected ? selected.type + " " + selectedId.slice(0, 7) : "Object unavailable in this step"}</h4>
            {trail.length > 1 && <button type="button" className="button secondary cursor-pointer" onClick={onBack}>Back one object</button>}
          </div>
          <p className="my-2 font-mono text-xs wrap-anywhere text-muted">{selectedId}</p>
          {selected?.type === "blob" && (
            <pre aria-label="Blob contents" className="max-h-60 overflow-auto rounded border border-line p-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap" tabIndex={0}>{selected.content}</pre>
          )}
          {selected?.type === "tree" && (
            selected.entries.length ? (
              <ul className="space-y-2">
                {selected.entries.map(([path, entry]) => (
                  <li key={path} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                    <span><code>{path}</code> <code className="text-xs text-muted">{entry.mode}</code></span>
                    <ObjectPointer id={entry.objectId} label={"Blob for " + path} follow={onFollow} />
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">This tree has no entries.</p>
          )}
          {selected?.type === "commit" && (
            <div className="space-y-2 text-sm wrap-anywhere">
              <p>{selected.message}</p>
              <ul className="space-y-1">
                <li><ObjectPointer id={selected.tree} label="Tree" follow={onFollow} /></li>
                {selected.parent && <li><ObjectPointer id={selected.parent} label="Parent" follow={onFollow} /></li>}
                {selected.mergeParent && <li><ObjectPointer id={selected.mergeParent} label="Second parent" follow={onFollow} /></li>}
              </ul>
              <p className="text-xs text-muted">Author and committer <code>{selected.identity}</code></p>
            </div>
          )}
          {!selected && <p className="text-sm text-muted">Step forward to where this object is created, or choose an object available in this snapshot.</p>}
        </section>
      )}
      {ids.length ? (
        <nav aria-label="Stored objects">
          <ul className="max-h-44 space-y-1 overflow-auto">
            {ids.map((id) => (
              <li key={id}>
                <button type="button" aria-current={selectedId === id ? "true" : undefined} onClick={() => onFollow(id)}
                  className="block w-full cursor-pointer rounded border border-transparent px-2 py-1 text-left font-mono text-xs wrap-anywhere text-muted hover:border-line aria-current:border-highlight-line aria-current:bg-highlight aria-current:text-accent">
                  {repository.objects[id].type} · {id}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      ) : <p className="text-sm text-muted">No objects yet.</p>}
    </div>
  );
}
