const definitions = {
  HEAD: "HEAD usually names the current branch. Before the first commit, that branch has no tip. A commit advances the branch reference while HEAD keeps naming the branch.",
  index: "The index records paths, file modes, and object IDs. Git uses its entries to build the next commit's tree. Entries remain in the index after a commit.",
  blob: "A blob stores file contents. The index and trees supply the file names and modes.",
  tree: "A tree records directory entries. Each entry names a blob or another tree and records an object ID and mode.",
  commit: "A commit points to a root tree and records its parents, identity metadata, and a message. The first commit has no parent.",
  branch: "A branch reference holds a commit ID. Creating a branch records a second reference at the chosen commit. Later commits advance the current branch.",
};

export function GitTerm({ term }: { term: keyof typeof definitions }) {
  return (
    <details className="mt-2 text-sm text-muted">
      <summary className="cursor-pointer text-accent">What is {term === "HEAD" ? "" : term === "index" ? "the " : "a "}<code>{term}</code>?</summary>
      <p className="mt-1">{definitions[term]}</p>
    </details>
  );
}
