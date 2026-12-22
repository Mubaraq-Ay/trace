"use client";

import { useEffect, useState } from "react";
import type { CommandResult } from "../lib/git/commands";
import type { RepositoryState } from "../lib/git/repository";

import { compareWorkingFiles } from "../lib/git/changes";
import { VisualDiff } from "./visual-diff";

function describeChanges(before: RepositoryState, after: RepositoryState) {
  const rows: { label: string; before: string; after: string }[] = [];
  if (before.head !== after.head) {
    rows.push({ label: "HEAD", before: before.head ?? "Uninitialized", after: after.head ?? "Uninitialized" });
  }
  if (before.origHead !== after.origHead) {
    rows.push({ label: "ORIG_HEAD", before: before.origHead ?? "Unset", after: after.origHead ?? "Unset" });
  }
  const previousLog = before.reflogs.HEAD ?? [];
  const nextLog = after.reflogs.HEAD ?? [];
  if (previousLog.length !== nextLog.length) {
    rows.push({ label: "Latest HEAD reflog entry", before: previousLog[0]?.action ?? "No entries", after: nextLog[0]?.action ?? "No entries" });
  }
  for (const ref of new Set([...Object.keys(before.refs), ...Object.keys(after.refs)])) {
    if (before.refs[ref] !== after.refs[ref]) {
      rows.push({ label: ref, before: before.refs[ref] ?? "No tip", after: after.refs[ref] ?? "No tip" });
    }
  }
  const beforeRemote = before.origin?.refs ?? {};
  const afterRemote = after.origin?.refs ?? {};
  for (const ref of new Set([...Object.keys(beforeRemote), ...Object.keys(afterRemote)])) {
    if (beforeRemote[ref] !== afterRemote[ref]) {
      rows.push({ label: "Origin · " + ref, before: beforeRemote[ref] ?? "No tip", after: afterRemote[ref] ?? "No tip" });
    }
  }
  for (const path of new Set([...Object.keys(before.index), ...Object.keys(after.index)])) {
    const oldId = before.index[path]?.objectId;
    const newId = after.index[path]?.objectId;
    if (oldId !== newId) rows.push({ label: "Index · " + path, before: oldId ?? "No entry", after: newId ?? "No entry" });
  }
  for (const [id, object] of Object.entries(after.objects)) {
    if (!before.objects[id]) rows.push({ label: "Object store · " + object.type, before: "Absent", after: id });
  }
  return rows;
}

export function CommandWalkthrough({ command, result, stepIndex, onStep }: {
  command: string;
  result: CommandResult;
  stepIndex: number;
  onStep: (index: number) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const lastIndex = result.steps.length - 1;
  const atResult = stepIndex === lastIndex;
  const before = result.steps[0].state;
  const after = result.steps[lastIndex].state;
  const changes = describeChanges(before, after);
  const workingFiles = compareWorkingFiles(before, after);

  useEffect(() => {
    if (!playing || atResult) return;
    const timer = window.setTimeout(() => {
      const next = stepIndex + 1;
      if (next === lastIndex) setPlaying(false);
      onStep(next);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [atResult, lastIndex, onStep, playing, stepIndex]);

  function chooseStep(index: number) {
    setPlaying(false);
    onStep(index);
  }

  return (
    <section className="mt-4 rounded-md border border-line p-3" aria-label="Command walkthrough">
      <p className="font-mono text-xs wrap-anywhere text-accent">{command}</p>
      <p className="mt-1 text-sm font-semibold">{result.purpose}</p>
      <p role="status" className="mt-1 text-sm text-muted">{result.steps[stepIndex].detail}</p>
      {result.output && result.output.length > 0 && (
        <pre aria-label={result.outputLabel ?? "Branch listing"} className="mt-2 rounded bg-terminal p-2 font-mono text-xs wrap-anywhere whitespace-pre-wrap">{result.output.join("\n")}</pre>
      )}
      <p className="mt-2 text-sm text-muted">{result.why}</p>
      {result.comparison && <VisualDiff comparison={result.comparison} />}
      {lastIndex > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-2 font-mono text-xs text-muted">{stepIndex + 1} / {result.steps.length}</span>
          <button type="button" className="button secondary disabled:opacity-60" disabled={stepIndex === 0} onClick={() => chooseStep(stepIndex - 1)}>Previous</button>
          <button type="button" className="button secondary disabled:opacity-60" disabled={atResult} onClick={() => chooseStep(stepIndex + 1)}>Next step</button>
          <button type="button" className="button secondary" onClick={() => {
            if (atResult) onStep(0);
            setPlaying(!playing);
          }}>{playing ? "Pause" : atResult ? "Replay steps" : "Play steps"}</button>
          {!atResult && <button type="button" className="button secondary" onClick={() => chooseStep(lastIndex)}>Show result</button>}
        </div>
      )}
      <details className="mt-3 border-t border-line pt-3 text-sm">
        <summary className="cursor-pointer font-medium">Compare before and after</summary>
        {changes.length === 0 && workingFiles.files.length === 0 && <p className="mt-2 text-muted">This command left the displayed repository state unchanged.</p>}
        {workingFiles.files.length > 0 && <VisualDiff comparison={workingFiles} />}
        {changes.length > 0 && (
          <ul className="mt-2 grid gap-2">
            {changes.map((change) => (
              <li key={change.label + change.after} className="rounded-md border border-line p-2">
                <p className="font-medium wrap-anywhere">{change.label}</p>
                <dl className="mt-1 grid gap-2 sm:grid-cols-2">
                  <div className="min-w-0"><dt className="text-xs text-muted">Before</dt><dd className="font-mono text-xs wrap-anywhere">{change.before}</dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted">After</dt><dd className="font-mono text-xs wrap-anywhere text-accent">{change.after}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  );
}
