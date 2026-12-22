import { headsPrefix, originPrefix } from "../lib/git/remote";
import type { RepositoryState } from "../lib/git/repository";

export function RemoteRepository({ repository, disabled, highlighted, onConnect, onAdvance, onInspect }: {
  repository: RepositoryState;
  disabled: boolean;
  highlighted: boolean;
  onConnect: () => void;
  onAdvance: () => void;
  onInspect: (id: string) => void;
}) {
  const origin = repository.origin;
  const main = "main";
  const names = new Set<string>([main]);
  for (const ref of Object.keys(origin?.refs ?? {})) names.add(ref.slice(headsPrefix.length));
  for (const ref of Object.keys(repository.refs)) if (ref.startsWith(originPrefix)) names.add(ref.slice(originPrefix.length));

  return (
    <section className={"border-b border-line p-4 sm:p-5" + (highlighted ? " bg-highlight" : "")} aria-labelledby="remote-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="remote-title" className="font-semibold">Remote repository</h3>
          <p className="mt-1 max-w-[65ch] text-sm text-muted">
            {origin ? <>Compare local branches, the last known <code>origin</code> tips, and the actual branches in the simulated remote.</>
              : "Add an empty simulated origin to practice pushing and fetching."}
          </p>
        </div>
        {origin ? (
          <button type="button" className="button secondary cursor-pointer disabled:opacity-60" disabled={disabled || !origin.refs[headsPrefix + main]} onClick={onAdvance}>
            Simulate collaborator commit
          </button>
        ) : (
          <button type="button" className="button secondary cursor-pointer disabled:opacity-60" disabled={disabled || !repository.head} onClick={onConnect}>
            Add simulated origin
          </button>
        )}
      </div>
      {origin && (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {Array.from(names).sort().map((name) => {
              const local = repository.refs[headsPrefix + name];
              const tracking = repository.refs[originPrefix + name];
              const actual = origin.refs[headsPrefix + name];
              return (
                <section key={name} aria-label={name + " reference comparison"} className="min-w-0 rounded border border-line bg-terminal p-3">
                  <h4 className="font-mono text-sm wrap-anywhere">{name}</h4>
                  <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-xs">
                    <dt className="text-muted">Local <code>{name}</code></dt>
                    <dd>{local ? <button type="button" className="cursor-pointer font-mono text-accent underline" aria-label={"Inspect local " + name} onClick={() => onInspect(local)}>{local.slice(0, 7)}</button> : "No tip"}</dd>
                    <dt className="text-muted">Tracking <code>origin/{name}</code></dt>
                    <dd>{tracking ? <button type="button" className="cursor-pointer font-mono text-accent underline" aria-label={"Inspect tracking origin/" + name} onClick={() => onInspect(tracking)}>{tracking.slice(0, 7)}</button> : "Unknown"}</dd>
                    <dt className="text-muted">Remote <code>{name}</code></dt>
                    <dd><code>{actual ? actual.slice(0, 7) : "No tip"}</code></dd>
                  </dl>
                  {actual && tracking !== actual && <p className="mt-2 text-xs text-accent">The tracking ref is stale. Fetch to refresh it.</p>}
                </section>
              );
            })}
          </div>
          {!origin.refs[headsPrefix + main] && <p className="mt-2 text-sm text-muted">Commit on <code>main</code> and run <code>git push origin main</code> to start the collaborator example.</p>}
        </>
      )}
    </section>
  );
}
