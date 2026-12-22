type BlobObject = {
  type: "blob";
  content: string;
};

type IndexEntry = {
  mode: "100644";
  objectId: string;
};

export type RepositoryState = {
  workingDirectory: Record<string, string>;
  index: Record<string, IndexEntry>;
  objects: Record<string, BlobObject>;
  refs: Record<string, string>;
  head: string;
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

export function editWorkingFile(state: RepositoryState, path: string, content: string): RepositoryState {
  return {
    ...state,
    workingDirectory: { ...state.workingDirectory, [path]: content },
  };
}

export function workingFileStatus(state: RepositoryState, path: string) {
  const entry = state.index[path];
  if (!entry) return "Untracked";
  return state.workingDirectory[path] === state.objects[entry.objectId].content
    ? "Matches index"
    : "Edited after staging";
}
