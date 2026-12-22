import { commitEntries, headId, stagedContent, type RepositoryState } from "./repository";

export type ResetMode = "soft" | "mixed" | "hard";

export function restorePath(state: RepositoryState, path: string, staged: boolean): RepositoryState {
  const conflicted = state.merge && Object.hasOwn(state.merge.conflicts, path);
  if (!staged) {
    if (conflicted) throw new Error("This path is unmerged. Edit the resolution and stage it with git add.");
    const entry = state.index[path];
    if (!Object.hasOwn(state.index, path)) throw new Error("No index entry for " + path + ".");
    return { ...state, workingDirectory: { ...state.workingDirectory, [path]: stagedContent(state, entry)! } };
  }

  const tip = headId(state);
  if (!tip) throw new Error("HEAD has no commit to restore from.");
  const committed = commitEntries(state, tip);
  if (!Object.hasOwn(committed, path) && !Object.hasOwn(state.index, path) && !conflicted) {
    throw new Error("No tracked path named " + path + ".");
  }
  const index = { ...state.index };
  if (Object.hasOwn(committed, path)) index[path] = committed[path];
  else delete index[path];

  if (!state.merge) return { ...state, index };
  const conflicts = { ...state.merge.conflicts };
  delete conflicts[path];
  return { ...state, index, merge: { ...state.merge, conflicts } };
}

export function resetSnapshots(state: RepositoryState, mode: ResetMode, target: string | undefined) {
  if (mode === "soft") {
    if (state.merge) throw new Error("A soft reset cannot run during a merge.");
    return state;
  }

  const index = commitEntries(state, target);
  if (mode === "mixed") return { ...state, index, merge: undefined };

  const workingDirectory = { ...state.workingDirectory };
  for (const path of [...Object.keys(state.index), ...Object.keys(state.merge?.conflicts ?? {})]) {
    if (!Object.hasOwn(index, path)) delete workingDirectory[path];
  }
  for (const [path, entry] of Object.entries(index)) {
    workingDirectory[path] = stagedContent(state, entry)!;
  }
  return { ...state, index, workingDirectory, merge: undefined };
}
