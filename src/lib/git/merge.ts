import { diffLines, stagedChanges } from "./changes";
import { ancestors, commitEntries, stagedContent, type IndexEntry, type RepositoryState } from "./repository";

function same(left?: IndexEntry, right?: IndexEntry) {
  return left?.objectId === right?.objectId;
}

function paths(...snapshots: Record<string, IndexEntry>[]) {
  return new Set(snapshots.flatMap((snapshot) => Object.keys(snapshot)));
}

// Preserve edits on paths whose snapshots agree, and refuse updates that would overwrite a local file.
export function updateFiles(state: RepositoryState, destination: RepositoryState["index"]) {
  const current = state.head ? state.refs[state.head] : undefined;
  const original = commitEntries(state, current);
  const index = { ...state.index };
  const workingDirectory = { ...state.workingDirectory };
  for (const path of paths(original, destination)) {
    if (same(original[path], destination[path])) continue;
    const entry = index[path];
    if (same(entry, destination[path])) continue;
    const content = entry ? stagedContent(state, entry) : undefined;
    if (!same(entry, original[path]) || workingDirectory[path] !== content) {
      throw new Error("Local changes to " + path + " would be overwritten.");
    }
    const next = destination[path];
    if (next) {
      index[path] = next;
      workingDirectory[path] = stagedContent(state, next)!;
    } else {
      delete index[path];
      delete workingDirectory[path];
    }
  }
  return { ...state, index, workingDirectory };
}

export function mergeRelationship(state: RepositoryState, ours: string, theirs: string) {
  const left = new Set(ancestors(state, [ours]).map(({ id }) => id));
  const right = ancestors(state, [theirs]);
  if (left.has(theirs)) return { kind: "up-to-date" } as const;
  if (right.some(({ id }) => id === ours)) return { kind: "fast-forward" } as const;

  const common = right.filter(({ id }) => left.has(id));
  const superseded = new Set<string>();
  for (const commit of common) {
    if (commit.parent) superseded.add(commit.parent);
    if (commit.mergeParent) superseded.add(commit.mergeParent);
  }
  const bases = common.filter(({ id }) => !superseded.has(id));
  if (bases.length !== 1) throw new Error("Trace supports merges with one common base commit.");
  return { kind: "three-way", base: bases[0].id } as const;
}

type Edit = { start: number; end: number; lines: string[] };

function edits(base: string, result: string) {
  const groups: Edit[] = [];
  let current: Edit | undefined;
  let offset = 0;
  for (const line of diffLines({ path: "", before: base, after: result })) {
    if (line.kind === "context") {
      current = undefined;
      offset++;
    } else {
      if (!current) {
        current = { start: offset, end: offset, lines: [] };
        groups.push(current);
      }
      if (line.kind === "added") current.lines.push(line.text);
      else current.end = ++offset;
    }
  }
  return groups;
}

function withNewline(text: string) {
  return text && !text.endsWith("\n") ? text + "\n" : text;
}

function mergeText(base: string, ours: string, theirs: string, branch: string) {
  const lines = base.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const remaining = [...edits(base, ours).map((edit) => ({ ...edit, side: "ours" })),
    ...edits(base, theirs).map((edit) => ({ ...edit, side: "theirs" }))].sort((a, b) => a.start - b.start);
  const result: string[] = [];
  let conflicted = false;
  let offset = 0;
  let cursor = 0;
  while (cursor < remaining.length) {
    const start = remaining[cursor].start;
    let end = remaining[cursor].end;
    const chunk = [remaining[cursor++]];
    while (cursor < remaining.length && remaining[cursor].start <= end) {
      const next = remaining[cursor++];
      chunk.push(next);
      end = Math.max(end, next.end);
    }
    const apply = (side: string) => {
      const output: string[] = [];
      let position = start;
      for (const edit of chunk.filter((entry) => entry.side === side)) {
        output.push(...lines.slice(position, edit.start), ...edit.lines);
        position = edit.end;
      }
      return output.concat(lines.slice(position, end)).join("");
    };
    const left = apply("ours");
    const right = apply("theirs");
    const original = lines.slice(start, end).join("");
    result.push(...lines.slice(offset, start));
    if (left === right || right === original) result.push(left);
    else if (left === original) result.push(right);
    else {
      result.push("<<<<<<< HEAD\n", withNewline(left), "=======\n", withNewline(right), ">>>>>>> " + branch + "\n");
      conflicted = true;
    }
    offset = end;
  }
  return { content: result.concat(lines.slice(offset)).join(""), conflicted };
}

export async function threeWayMerge(
  state: RepositoryState, baseId: string, ourId: string, theirId: string, branch: string,
  makeBlob: (text: string) => Promise<string>,
) {
  if (stagedChanges(state).length) throw new Error("Commit the staged changes before merging.");
  const base = commitEntries(state, baseId);
  const ours = commitEntries(state, ourId);
  const theirs = commitEntries(state, theirId);
  const destination: RepositoryState["index"] = {};
  const conflicts: NonNullable<RepositoryState["merge"]>["conflicts"] = {};
  const marked: Record<string, string> = {};
  const objects = { ...state.objects };

  for (const path of paths(base, ours, theirs)) {
    const left = ours[path];
    const right = theirs[path];
    const original = base[path];
    if (same(left, right) || same(original, right)) {
      if (left) destination[path] = left;
    } else if (same(original, left)) {
      if (right) destination[path] = right;
    } else {
      if (!left || !right) throw new Error("Trace supports text conflicts between two file versions.");
      const result = mergeText(original ? stagedContent(state, original)! : "", stagedContent(state, left)!, stagedContent(state, right)!, branch);
      if (result.conflicted) {
        conflicts[path] = { base: original, ours: left, theirs: right };
        marked[path] = result.content;
        destination[path] = left;
      } else {
        const id = await makeBlob(result.content);
        objects[id] = { type: "blob", content: result.content };
        destination[path] = { mode: "100644", objectId: id };
      }
    }
  }

  const next = updateFiles({ ...state, objects }, destination);
  for (const [path, content] of Object.entries(marked)) {
    if (next.workingDirectory[path] !== stagedContent(state, ours[path])) {
      throw new Error("Local changes to " + path + " would be overwritten.");
    }
    delete next.index[path];
    next.workingDirectory[path] = content;
  }
  return { ...next, merge: { target: theirId, conflicts } };
}
