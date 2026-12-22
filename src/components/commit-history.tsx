import { currentHistory, localBranches, type RepositoryState } from "../lib/git/repository";

export function CommitHistory({ repository }: { repository: RepositoryState }) {
  const commits = currentHistory(repository);
  const branches = localBranches(repository);

  if (commits.length === 0) {
    return <p className="mt-2 text-sm text-muted">No commits yet. Create a commit to start the history.</p>;
  }

  return (
    <>
      <p className="mt-2 text-xs text-muted">Newest first. Arrows point to parent commits.</p>
      <ol className="mt-3">
        {commits.map((commit, index) => (
          <li key={commit.id} className="relative py-2 pl-7">
            <div className="pointer-events-none absolute left-0 top-0 h-full w-5 text-accent" aria-hidden="true">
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
            </div>
            <ul className="mb-1 flex flex-wrap gap-1 empty:hidden" aria-label="Branch tips">
              {branches.filter((branch) => branch.tip === commit.id).map((branch) => (
                <li key={branch.name} className="max-w-full rounded border border-highlight-line bg-highlight px-1.5 py-0.5 font-mono text-xs wrap-anywhere text-accent">
                  {branch.current ? "HEAD → " : ""}{branch.name}
                </li>
              ))}
            </ul>
            <details className="rounded-md border border-line bg-panel">
              <summary className="cursor-pointer px-2 py-1.5 text-sm wrap-anywhere">
                <code className="mr-2 text-xs text-muted">{commit.id.slice(0, 7)}</code>{commit.message}
              </summary>
              <div className="space-y-1 border-t border-line p-2 font-mono text-xs wrap-anywhere text-muted">
                <p>Commit {commit.id}</p>
                <p>Tree {commit.tree}</p>
                <p>{commit.parent ? "Parent " + commit.parent : "Root commit"}</p>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </>
  );
}
