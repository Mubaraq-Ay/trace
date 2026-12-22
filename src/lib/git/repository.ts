type BlobObject = {
  type: "blob";
  content: string;
};

export type IndexEntry = {
  mode: "100644";
  objectId: string;
};

type GitObject = BlobObject
  | { type: "tree"; entries: [string, IndexEntry][] }
  | { type: "commit"; tree: string; parent?: string; mergeParent?: string; message: string; identity: string };

export type RepositoryState = {
  workingDirectory: Record<string, string>;
  index: Record<string, IndexEntry>;
  objects: Record<string, GitObject>;
  refs: Record<string, string>;
  head: string | null;
  merge?: {
    target: string;
    conflicts: Record<string, { base?: IndexEntry; ours?: IndexEntry; theirs?: IndexEntry }>;
  };
};

const starterHtml = "<h1>Hello Git</h1>\n";
// Verified with git ls-files --stage for the exact UTF-8 bytes above.
const starterBlobId = "5b549bf47d230fc801e0f3b56eee657b9d0dc6ce";

export function createExampleRepository(): RepositoryState {
  return {
    workingDirectory: {
      "index.html": starterHtml,
      "README.md": "# Hello Git\n\nTry editing index.html after it has been staged.\n",
    },
    index: { "index.html": { mode: "100644", objectId: starterBlobId } },
    objects: { [starterBlobId]: { type: "blob", content: starterHtml } },
    refs: {},
    head: "refs/heads/main",
  };
}

export function createUninitializedWorkspace(): RepositoryState {
  return { ...createExampleRepository(), index: {}, objects: {}, head: null };
}

export function stagedContent(state: RepositoryState, entry: IndexEntry) {
  const object = state.objects[entry.objectId];
  return object?.type === "blob" ? object.content : undefined;
}

export function editWorkingFile(state: RepositoryState, path: string, content: string): RepositoryState {
  return {
    ...state,
    workingDirectory: { ...state.workingDirectory, [path]: content },
  };
}

export function workingFileStatus(state: RepositoryState, path: string) {
  if (state.merge && Object.hasOwn(state.merge.conflicts, path)) return "Merge conflict";
  const entry = state.index[path];
  if (!entry) return "Untracked";
  return state.workingDirectory[path] === stagedContent(state, entry)
    ? "Matches index"
    : "Edited after staging";
}

export function localBranches(state: RepositoryState) {
  return Object.keys(state.refs)
    .filter((ref) => ref.startsWith("refs/heads/"))
    .sort()
    .map((ref) => ({
      name: ref.slice("refs/heads/".length),
      tip: state.refs[ref],
      current: ref === state.head,
    }));
}

export function currentHistory(state: RepositoryState) {
  const history = [];
  let id: string | undefined = state.head ? state.refs[state.head] : undefined;
  while (id) {
    const object = state.objects[id];
    if (object?.type !== "commit") break;
    history.push({ id, ...object });
    id = object.parent;
  }
  return history;
}

export function commitEntries(state: RepositoryState, id: string | undefined) {
  const commit = id ? state.objects[id] : undefined;
  const tree = commit?.type === "commit" ? state.objects[commit.tree] : undefined;
  return tree?.type === "tree" ? Object.fromEntries(tree.entries) : {};
}

export function ancestors(state: RepositoryState, tips: string[]) {
  const visited = new Set<string>();
  const history: ReturnType<typeof currentHistory> = [];
  const pending = tips.map((id) => ({ id, expanded: false }));
  while (pending.length) {
    const { id, expanded } = pending.pop()!;
    const commit = state.objects[id];
    if (commit?.type !== "commit") continue;
    if (expanded) {
      history.push({ id, ...commit });
    } else if (!visited.has(id)) {
      visited.add(id);
      pending.push({ id, expanded: true });
      if (commit.parent) pending.push({ id: commit.parent, expanded: false });
      if (commit.mergeParent) pending.push({ id: commit.mergeParent, expanded: false });
    }
  }
  return history.reverse();
}
