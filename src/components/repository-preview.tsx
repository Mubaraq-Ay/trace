"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ReplayIcon } from "@hugeicons/core-free-icons";

type Stage = "working" | "blob" | "index";

const explanations: Record<Stage, string> = {
  working: "Start with a new file in the working directory. Run git add to see what Git records.",
  blob: "Git stores the contents of index.html as a blob in the object store.",
  index: "The index records the path and points to the blob. The file is staged for the next commit.",
};

export function RepositoryPreview() {
  const [stage, setStage] = useState<Stage>("working");

  function advance() {
    setStage(stage === "working" ? "blob" : stage === "blob" ? "index" : "working");
  }

  return (
    <figure className="preview" aria-label="Interactive staging walkthrough">
      <figcaption className="preview-header">
        <span className="flex items-center gap-2"><span className="signal" aria-hidden="true" /> Repository preview</span>
        <code className="muted">~/hello-git</code>
      </figcaption>
      <div className="preview-command">
        <code><span aria-hidden="true">$</span> git add index.html</code>
        <button type="button" className="button secondary preview-action" onClick={advance}>
          {stage === "working" ? "Run demo" : stage === "blob" ? "Next step" : "Replay"}
          <HugeiconsIcon icon={stage === "index" ? ReplayIcon : ArrowRight01Icon} size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="preview-stores">
        <div className={stage === "working" ? "store store-active" : "store"}>
          <h3>Working directory</h3>
          <code>index.html</code>
          <small>File on disk</small>
        </div>
        <div className={stage === "index" ? "store store-active store-changed" : "store"}>
          <h3>Staging area</h3>
          <code>{stage === "index" ? "index.html" : "—"}</code>
          <small>{stage === "index" ? "Staged for commit" : "No entry for this file"}</small>
        </div>
        <div className={stage === "blob" ? "store store-active store-changed" : "store"}>
          <h3>Object store</h3>
          <code>{stage === "working" ? "—" : "blob"}</code>
          <small>{stage === "working" ? "New blob pending" : "File contents"}</small>
        </div>
      </div>
      <div className="history">
        <div className="history-label"><span>Commit history</span><code>HEAD → main</code></div>
        <div className="history-track">
          <svg viewBox="0 0 120 24" width="120" height="24" role="img" aria-label="The current commit points to its parent">
            <path d="M10 12h96m-86-4-6 4 6 4" fill="none" stroke="var(--color-muted)" />
            <circle cx="9" cy="12" r="5" fill="var(--color-panel)" stroke="var(--color-muted)" />
            <circle cx="110" cy="12" r="8" fill="var(--color-highlight)" />
            <circle cx="110" cy="12" r="4" fill="var(--color-accent)" />
          </svg>
          <span className="muted">History unchanged</span>
        </div>
      </div>
      <p className="preview-note" role="status">{explanations[stage]}</p>
    </figure>
  );
}
