export function RepositoryPreview() {
  return (
    <figure className="preview" aria-label="Repository preview after staging index.html">
      <figcaption className="preview-header">
        <span className="flex items-center gap-2"><span className="signal" aria-hidden="true" /> Repository preview</span>
        <code className="muted">~/hello-git</code>
      </figcaption>
      <div className="preview-command"><span aria-hidden="true">$</span> <code>git add index.html</code></div>
      <div className="preview-stores">
        <div className="store">
          <h3>Working directory</h3>
          <code>index.html</code>
          <small>File on disk</small>
        </div>
        <div className="store store-active">
          <h3>Staging area</h3>
          <code>index.html</code>
          <small>Staged for commit</small>
        </div>
        <div className="store">
          <h3>Object store</h3>
          <code>blob</code>
          <small>File contents</small>
        </div>
      </div>
      <div className="history">
        <div className="history-label"><span>Commit history</span><code>HEAD → main</code></div>
        <div className="history-track">
          <svg viewBox="0 0 120 24" width="120" height="24" role="img" aria-label="The current commit points to its parent">
            <path d="M10 12h96m-86-4-6 4 6 4" fill="none" stroke="#65736e" />
            <circle cx="9" cy="12" r="5" fill="#151f1b" stroke="#84948d" />
            <circle cx="110" cy="12" r="8" fill="#163b2d" />
            <circle cx="110" cy="12" r="4" fill="#76e8b8" />
          </svg>
          <span className="muted">History unchanged</span>
        </div>
      </div>
      <p className="preview-note">Git stores the file contents as a blob. The index records the path and points to that blob.</p>
    </figure>
  );
}
