import { commitEntries, stagedContent, type RepositoryState } from "./repository";

type Snapshot = Record<string, string>;
export type FileChange = { path: string; before: string | undefined; after: string | undefined };
export type Comparison = { from: string; to: string; files: FileChange[] };
type DiffLine = { kind: "context" | "removed" | "added"; text: string };

function indexSnapshot(state: RepositoryState): Snapshot {
  const files: [string, string][] = [];
  for (const [path, entry] of Object.entries(state.index)) {
    const content = stagedContent(state, entry);
    if (content !== undefined) files.push([path, content]);
  }
  return Object.fromEntries(files);
}

function commitSnapshot(state: RepositoryState, id: string | undefined): Snapshot {
  return indexSnapshot({ ...state, index: commitEntries(state, id) });
}

function compare(before: Snapshot, after: Snapshot): FileChange[] {
  return Array.from(new Set([...Object.keys(before), ...Object.keys(after)])).sort().flatMap((path) => {
    const oldContent = Object.hasOwn(before, path) ? before[path] : undefined;
    const newContent = Object.hasOwn(after, path) ? after[path] : undefined;
    return oldContent === newContent ? [] : [{ path, before: oldContent, after: newContent }];
  });
}

function headId(state: RepositoryState) {
  return state.head ? state.refs[state.head] : undefined;
}

export function unstagedChanges(state: RepositoryState) {
  const snapshot = indexSnapshot(state);
  // A plain Git diff excludes working files that have no index entry.
  return compare(snapshot, Object.fromEntries(Object.entries(state.workingDirectory).filter(([path]) => Object.hasOwn(snapshot, path))));
}

export function stagedChanges(state: RepositoryState) {
  return compare(commitSnapshot(state, headId(state)), indexSnapshot(state));
}

function flag(change: FileChange) {
  if (change.before === undefined) return "A";
  if (change.after === undefined) return "D";
  return "M";
}

export function shortStatus(state: RepositoryState) {
  const staged = new Map(stagedChanges(state).map((change) => [change.path, flag(change)]));
  const unstaged = new Map(unstagedChanges(state).map((change) => [change.path, flag(change)]));
  const conflicts = state.merge?.conflicts ?? {};
  const tracked = Array.from(new Set([...staged.keys(), ...unstaged.keys(), ...Object.keys(conflicts)])).sort();
  const untracked = Object.keys(state.workingDirectory).filter((path) => !Object.hasOwn(state.index, path) && !Object.hasOwn(conflicts, path)).sort();
  return [
    ...tracked.map((path) => {
      const conflict = Object.hasOwn(conflicts, path) ? conflicts[path] : undefined;
      const code = conflict ? (conflict.base ? "UU" : "AA") : (staged.get(path) ?? " ") + (unstaged.get(path) ?? " ");
      return code + " " + path;
    }),
    ...untracked.map((path) => "?? " + path),
  ];
}

function resolveCommit(state: RepositoryState, revision: string) {
  const tip = headId(state);
  const head = tip ? state.objects[tip] : undefined;
  const named = revision === "HEAD" ? tip
    : revision === "HEAD^" && head?.type === "commit" ? head.parent
    : state.refs["refs/heads/" + revision];
  if (named) return named;
  if (/^[a-f0-9]{4,40}$/i.test(revision)) {
    const matches = Object.keys(state.objects).filter((id) => id.startsWith(revision.toLowerCase()));
    if (matches.length === 1 && state.objects[matches[0]].type === "commit") return matches[0];
  }
  throw new Error("Cannot resolve commit " + revision + ".");
}

export function compareCommits(state: RepositoryState, from: string, to: string): Comparison {
  const before = resolveCommit(state, from);
  const after = resolveCommit(state, to);
  return { from, to, files: compare(commitSnapshot(state, before), commitSnapshot(state, after)) };
}

export function diffLines(change: FileChange): DiffLine[] {
  const before = change.before?.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const after = change.after?.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const width = after.length + 1;
  // Limit memory for unusually large pasted files. A full replacement still shows both versions.
  if ((before.length + 1) * width > 250_000) {
    return [...before.map((text) => ({ kind: "removed" as const, text })), ...after.map((text) => ({ kind: "added" as const, text }))];
  }

  const lengths = new Uint32Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      lengths[i * width + j] = before[i] === after[j]
        ? 1 + lengths[(i + 1) * width + j + 1]
        : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) {
      lines.push({ kind: "context", text: before[i++] });
      j++;
    } else if (i < before.length && (j === after.length || lengths[(i + 1) * width + j] >= lengths[i * width + j + 1])) {
      lines.push({ kind: "removed", text: before[i++] });
    } else {
      lines.push({ kind: "added", text: after[j++] });
    }
  }
  return lines;
}
