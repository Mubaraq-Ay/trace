"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ReplayIcon } from "@hugeicons/core-free-icons";
import { createExampleRepository, editWorkingFile, workingFileStatus } from "../lib/git/repository";

const firstPath = "index.html";

export function PlaygroundWorkspace() {
  const [repository, setRepository] = useState(createExampleRepository);
  const [selectedPath, setSelectedPath] = useState(firstPath);
  const [notice, setNotice] = useState("");
  const files = Object.keys(repository.workingDirectory);
  const branch = repository.head.replace("refs/heads/", "");
  const tip = repository.refs[repository.head];

  function resetWorkspace() {
    setRepository(createExampleRepository());
    setSelectedPath(firstPath);
    setNotice("Workspace reset.");
  }

  return (
    <section className="mt-8 overflow-hidden rounded-xl border border-line bg-panel" aria-labelledby="workspace-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div>
          <h2 id="workspace-title" className="text-lg tracking-tight">Example repository</h2>
          <p className="mt-1 font-mono text-xs text-muted">HEAD → {branch} · {tip ? tip.slice(0, 7) : "No commits yet"}</p>
        </div>
        <button type="button" className="button secondary cursor-pointer" onClick={resetWorkspace}>
          <HugeiconsIcon icon={ReplayIcon} size={16} aria-hidden="true" />
          Reset workspace
        </button>
        <span className="sr-only" role="status">{notice}</span>
      </div>

      <div className="grid layout:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="min-w-0 border-b border-line p-4 sm:p-5 layout:border-r layout:border-b-0" aria-labelledby="files-title">
          <h3 id="files-title" className="font-semibold">Working directory</h3>
          <ul className="my-3 grid gap-1.5">
            {files.map((path) => (
              <li key={path}>
                <button
                  type="button"
                  aria-pressed={path === selectedPath}
                  onClick={() => setSelectedPath(path)}
                  className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-md border border-transparent px-3 py-2 text-left text-sm hover:border-line aria-pressed:border-highlight-line aria-pressed:bg-highlight"
                >
                  <code>{path}</code>
                  <span className="text-xs text-muted">{workingFileStatus(repository, path)}</span>
                </button>
              </li>
            ))}
          </ul>
          <label htmlFor="working-file" className="block text-sm text-muted">Edit <code>{selectedPath}</code></label>
          <textarea
            id="working-file"
            value={repository.workingDirectory[selectedPath]}
            onChange={(event) => {
              const content = event.currentTarget.value;
              setRepository((current) => editWorkingFile(current, selectedPath, content));
              setNotice("");
            }}
            spellCheck={false}
            rows={7}
            className="mt-2 block w-full resize-y rounded-md border border-line bg-terminal p-3 font-mono text-sm leading-relaxed"
          />
        </section>

        <div className="min-w-0 divide-y divide-line">
          <section className="p-4 sm:p-5" aria-labelledby="index-title">
            <h3 id="index-title" className="font-semibold">Staging area</h3>
            <p className="my-2 text-sm text-muted">Inspect the snapshot already in the index. Try editing the working copy and comparing the two.</p>
            {Object.entries(repository.index).map(([path, entry]) => (
              <details key={path} className="rounded-md border border-line">
                <summary className="cursor-pointer rounded-md px-3 py-2 text-sm">
                  <code>{path}</code> <span className="text-xs text-muted">· Staged</span>
                </summary>
                <div className="border-t border-line p-3">
                  <p className="mb-2 font-mono text-xs wrap-anywhere text-muted">{entry.mode} · {entry.objectId}</p>
                  <pre className="rounded bg-terminal p-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{repository.objects[entry.objectId].content}</pre>
                </div>
              </details>
            ))}
          </section>
          <section className="p-4 sm:p-5" aria-labelledby="objects-title">
            <h3 id="objects-title" className="font-semibold">Object store</h3>
            <ul className="mt-2 space-y-1">
              {Object.entries(repository.objects).map(([id, object]) => (
                <li key={id} className="font-mono text-xs wrap-anywhere text-muted">{object.type} · {id}</li>
              ))}
            </ul>
          </section>
          <section className="p-4 sm:p-5" aria-labelledby="history-title">
            <h3 id="history-title" className="font-semibold">Commit history</h3>
            <p className="mt-2 text-sm text-muted">No commits yet. The first commit will record a snapshot of the index.</p>
          </section>
        </div>
      </div>
    </section>
  );
}
