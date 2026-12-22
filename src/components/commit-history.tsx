import { ancestors, localBranches, type RepositoryState } from "../lib/git/repository";

import { originPrefix } from "../lib/git/remote";

export function CommitHistory({ repository, onInspect }: { repository: RepositoryState; onInspect: (id: string) => void }) {
  const branches = localBranches(repository);
  const pointers = [
    ...branches.map((branch) => ({ ...branch, remote: false })),
    ...Object.entries(repository.refs).filter(([ref]) => ref.startsWith(originPrefix)).map(([ref, tip]) =>
      ({ name: ref.slice("refs/remotes/".length), tip, current: false, remote: true })),
  ];
  const commits = ancestors(repository, pointers.map((pointer) => pointer.tip));

  if (commits.length === 0) {
    return <p className="mt-2 text-sm text-muted">No commits yet. Create a commit to start the history.</p>;
  }

  const linear = commits.every((commit, index) => !commit.mergeParent && commit.parent === commits[index + 1]?.id);
  const positions = new Map(commits.map((commit, index) => [commit.id, 14 + index * 24]));

  return (
    <>
      <p className="mt-2 text-xs text-muted">Descendants appear before their parents. Arrows point to parent commits.</p>
      {!linear && (
        <div className="mt-3 max-h-56 overflow-auto rounded border border-line bg-terminal" tabIndex={0} aria-label="Commit ancestry diagram">
          <svg width="155" height={28 + (commits.length - 1) * 24} role="img" aria-label="Parent links between commit IDs">
            {commits.map((commit) => (
              <g key={commit.id} transform={"translate(0 " + positions.get(commit.id) + ")"}>
                {[commit.parent, commit.mergeParent].map((parent, index) => {
                  const parentY = parent ? positions.get(parent) : undefined;
                  if (parentY === undefined) return null;
                  const end = parentY - positions.get(commit.id)! - 5;
                  const lane = index === 0 ? 32 : 53;
                  return <path key={parent} d={"M 14 4 C " + lane + " 9 " + lane + " " + (end - 7) + " 14 " + end + " m 3 -3 l -3 3 -3 -3"} fill="none" stroke={index ? "var(--color-muted)" : "var(--color-accent)"} />;
                })}
                <circle cx="14" cy="0" r="4" fill="var(--color-panel)" stroke="var(--color-accent)" />
                <text x="67" y="4" className="fill-ink font-mono text-xs">{commit.id.slice(0, 7)}</text>
              </g>
            ))}
          </svg>
        </div>
      )}
      <ol className="mt-3">
        {commits.map((commit, index) => (
          <li key={commit.id} className={linear ? "relative py-2 pl-7" : "py-2"}>
            {linear && <div className="pointer-events-none absolute left-0 top-0 h-full w-5 text-accent" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 20 20" className="absolute top-2 z-10">
                <circle cx="10" cy="10" r="4" fill="var(--color-panel)" stroke="currentColor" strokeWidth="2" />
              </svg>
              {index > 0 && <div className="absolute top-0 left-[9.5px] h-[18px] border-l border-accent/60" />}
              {commit.parent && (
                <>
                  <div className="absolute top-[18px] bottom-0 left-[9.5px] border-l border-accent/60" />
                  <svg width="20" height="10" viewBox="0 0 20 10" className="absolute bottom-0">
                    <path d="m6 3 4 4 4-4" fill="none" stroke="currentColor" />
                  </svg>
                </>
              )}
            </div>}
            <ul className="mb-1 flex flex-wrap gap-1 empty:hidden" aria-label="Branch tips">
              {pointers.filter((branch) => branch.tip === commit.id).map((branch) => (
                <li key={branch.name + (branch.remote ? ":remote" : ":local")} className="max-w-full rounded border border-highlight-line bg-highlight px-1.5 py-0.5 font-mono text-xs wrap-anywhere text-accent">
                  <button type="button" className="cursor-pointer text-left hover:underline" aria-label={branch.remote ? "Inspect remote-tracking " + branch.name : "Inspect " + branch.name + " branch tip"} onClick={() => onInspect(branch.tip)}>
                    {branch.current ? "HEAD → " : ""}{branch.name}
                  </button>
                </li>
              ))}
            </ul>
            <details className="rounded-md border border-line bg-panel">
              <summary className="cursor-pointer px-2 py-1.5 text-sm wrap-anywhere">
                <code className="mr-2 text-xs text-muted">{commit.id.slice(0, 7)}</code>{commit.message}
              </summary>
              <div className="space-y-1 border-t border-line p-2 font-mono text-xs wrap-anywhere text-muted">
                <button type="button" className="cursor-pointer text-left text-accent underline" onClick={() => onInspect(commit.id)}>Inspect commit <code>{commit.id}</code></button>
                <p>Tree {commit.tree}</p>
                <p>{commit.parent ? "Parent " + commit.parent : "Root commit"}</p>
                {commit.mergeParent && <p>Second parent {commit.mergeParent}</p>}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </>
  );
}
