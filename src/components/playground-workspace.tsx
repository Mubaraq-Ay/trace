"use client";

import { useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ReplayIcon } from "@hugeicons/core-free-icons";
import { createExampleRepository, createUninitializedWorkspace, editWorkingFile, stagedContent, workingFileStatus } from "../lib/git/repository";
import { runCommand, type CommandResult } from "../lib/git/commands";

import { CommitHistory } from "./commit-history";

const firstPath = "index.html";

export function PlaygroundWorkspace() {
  const [current, setRepository] = useState(createExampleRepository);
  const [selectedPath, setSelectedPath] = useState(firstPath);
  const [notice, setNotice] = useState("");
  const [input, setInput] = useState("");
  const [result, setResult] = useState<CommandResult>();
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const step = result?.steps[stepIndex];
  const inspecting = result !== undefined && stepIndex < result.steps.length - 1;
  const repository = step?.state ?? current;
  const files = Object.keys(repository.workingDirectory);
  const branch = repository.head?.replace("refs/heads/", "");
  const tip = repository.head ? repository.refs[repository.head] : undefined;
  const suggestions = repository.head
    ? ["git add " + selectedPath, 'git commit -m "Save snapshot"', "git branch", ...(tip ? ["git branch lesson"] : [])]
    : ["git init"];

  async function submitCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running || inspecting) return;
    setRunning(true);
    setError("");
    try {
      const next = await runCommand(current, input);
      setResult(next);
      setStepIndex(0);
      setRepository(next.steps[next.steps.length - 1].state);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Command could not run.");
    } finally {
      setRunning(false);
    }
  }

  function highlight(section: string) {
    return step?.focus === section ? " bg-highlight motion-safe:transition-colors" : "";
  }

  function resetWorkspace(fromScratch = false) {
    setRepository(fromScratch ? createUninitializedWorkspace() : createExampleRepository());
    setResult(undefined);
    setError("");
    setInput("");
    setSelectedPath(firstPath);
    setNotice("Workspace reset.");
  }

  return (
    <section className="mt-8 overflow-hidden rounded-xl border border-line bg-panel" aria-labelledby="workspace-title">
      <div className={"flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5" + highlight("references")}>
        <div>
          <h2 id="workspace-title" className="text-lg tracking-tight">Repository workspace</h2>
          <p className="mt-1 font-mono text-xs text-muted">{branch ? "HEAD → " + branch + " · " + (tip ? tip.slice(0, 7) : "Unborn branch") : "Git is not initialized"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="button secondary cursor-pointer disabled:opacity-60" disabled={running} onClick={() => resetWorkspace(true)}>
            Start from scratch
          </button>
          <button type="button" className="button secondary cursor-pointer disabled:opacity-60" disabled={running} onClick={() => resetWorkspace()}>
            <HugeiconsIcon icon={ReplayIcon} size={16} aria-hidden="true" />
            Reset workspace
          </button>
        </div>
        <span className="sr-only" role="status">{notice}</span>
      </div>

      <div className="border-b border-line p-4 sm:p-5">
        <form onSubmit={submitCommand}>
          <label htmlFor="git-command" className="block text-sm font-semibold">Git command</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              id="git-command"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-md border border-line bg-terminal px-3 py-2 font-mono text-sm"
            />
            <button type="submit" disabled={running || inspecting || !input.trim()} className="button primary cursor-pointer disabled:opacity-60">
              {running ? "Running…" : "Run command"}
            </button>
          </div>
        </form>
        <div className="mt-2 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button key={suggestion} type="button" className="button secondary cursor-pointer font-mono" onClick={() => setInput(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-ink">{error}</p>}
        {result && (
          <div className="mt-4 rounded-md border border-line p-3">
            <p className="text-sm font-semibold">{result.purpose}</p>
            <p role="status" className="mt-1 text-sm text-muted">{step?.detail}</p>
            {result.output && result.output.length > 0 && (
              <pre aria-label="Branch listing" className="mt-2 rounded bg-terminal p-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{result.output.join("\n")}</pre>
            )}
            <p className="mt-2 text-sm text-muted">{result.why}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="mr-2 font-mono text-xs text-muted">{stepIndex + 1} / {result.steps.length}</span>
              <button type="button" className="button secondary disabled:opacity-60" disabled={stepIndex === 0} onClick={() => setStepIndex(stepIndex - 1)}>Previous</button>
              <button type="button" className="button secondary disabled:opacity-60" disabled={!inspecting} onClick={() => setStepIndex(stepIndex + 1)}>Next step</button>
              {inspecting && <button type="button" className="button secondary" onClick={() => setStepIndex(result.steps.length - 1)}>Show result</button>}
            </div>
          </div>
        )}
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
            readOnly={inspecting || running}
            onChange={(event) => {
              const content = event.currentTarget.value;
              setRepository((current) => editWorkingFile(current, selectedPath, content));
              setNotice("");
              setResult(undefined);
            }}
            spellCheck={false}
            rows={7}
            className="mt-2 block w-full resize-y rounded-md border border-line bg-terminal p-3 font-mono text-sm leading-relaxed"
          />
        </section>

        <div className="min-w-0 divide-y divide-line">
          <section className={"p-4 sm:p-5" + highlight("index")} aria-labelledby="index-title">
            <h3 id="index-title" className="font-semibold">Staging area</h3>
            <p className="my-2 text-sm text-muted">Inspect the file versions Git has in the index.</p>
            {Object.keys(repository.index).length === 0 && <p className="text-sm text-muted">The index has no entries.</p>}
            {Object.entries(repository.index).map(([path, entry]) => (
              <details key={path} className="rounded-md border border-line">
                <summary className="cursor-pointer rounded-md px-3 py-2 text-sm">
                  <code>{path}</code> <span className="text-xs text-muted">· Index entry</span>
                </summary>
                <div className="border-t border-line p-3">
                  <p className="mb-2 font-mono text-xs wrap-anywhere text-muted">{entry.mode} · {entry.objectId}</p>
                  <pre className="rounded bg-terminal p-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{stagedContent(repository, entry)}</pre>
                </div>
              </details>
            ))}
          </section>
          <section className={"p-4 sm:p-5" + highlight("objects")} aria-labelledby="objects-title">
            <h3 id="objects-title" className="font-semibold">Object store</h3>
            {Object.keys(repository.objects).length === 0 && <p className="mt-2 text-sm text-muted">No objects yet.</p>}
            <ul className="mt-2 space-y-1">
              {Object.entries(repository.objects).map(([id, object]) => (
                <li key={id} className="font-mono text-xs wrap-anywhere text-muted">
                  <details>
                    <summary className="cursor-pointer">{object.type} · {id}</summary>
                    {object.type === "blob" && <pre className="mt-1 whitespace-pre-wrap">{object.content}</pre>}
                    {object.type === "tree" && (
                      <ul className="mt-1">{object.entries.map(([path, entry]) => <li key={path}>{entry.mode} {path} → {entry.objectId}</li>)}</ul>
                    )}
                    {object.type === "commit" && (
                      <div className="mt-1">
                        <p>{object.message}</p>
                        <p>Tree {object.tree}</p>
                        {object.parent && <p>Parent {object.parent}</p>}
                        <p>Author and committer {object.identity}</p>
                      </div>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          </section>
          <section className={"p-4 sm:p-5" + highlight("history")} aria-labelledby="history-title">
            <h3 id="history-title" className="font-semibold">Commit history</h3>
            <CommitHistory repository={repository} />
          </section>
        </div>
      </div>
    </section>
  );
}
