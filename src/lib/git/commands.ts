import { localBranches, type IndexEntry, type RepositoryState } from "./repository";

import { compareCommits, shortStatus, stagedChanges, unstagedChanges, type Comparison } from "./changes";

type Focus = "references" | "index" | "objects" | "history";

export type CommandStep = { detail: string; state: RepositoryState; focus?: Focus };
export type CommandResult = { purpose: string; why: string; steps: CommandStep[]; output?: string[]; outputLabel?: string; comparison?: Comparison };

const encode = new TextEncoder();

async function objectId(type: string, payload: Uint8Array<ArrayBuffer>) {
  const header = encode.encode(type + " " + payload.length + "\0");
  const bytes = new Uint8Array(header.length + payload.length);
  bytes.set(header);
  bytes.set(payload, header.length);
  const digest = await globalThis.crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function treeBytes(entries: [string, IndexEntry][]) {
  // The playground exposes fixed ASCII filenames in the repository root.
  const records = entries.map(([path, entry]) => {
    const prefix = encode.encode(entry.mode + " " + path + "\0");
    const record = new Uint8Array(prefix.length + 20);
    record.set(prefix);
    for (let i = 0; i < 20; i++) {
      record[prefix.length + i] = Number.parseInt(entry.objectId.slice(i * 2, i * 2 + 2), 16);
    }
    return record;
  });
  const bytes = new Uint8Array(records.reduce((length, record) => length + record.length, 0));
  let offset = 0;
  for (const record of records) {
    bytes.set(record, offset);
    offset += record.length;
  }
  return bytes;
}

function isBranchName(name: string) {
  const forbidden = " ~^:?*[\\";
  return name !== "HEAD"
    && !name.startsWith("-")
    && !name.endsWith(".")
    && !name.includes("..")
    && !name.includes("@{")
    && !Array.from(name).some((character) => forbidden.includes(character) || character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
    && name.split("/").every((part) => part && !part.startsWith(".") && !part.endsWith(".lock"));
}

export async function runCommand(state: RepositoryState, input: string, now = new Date()): Promise<CommandResult> {
  const command = input.trim();
  const before = { detail: "Repository state before the command.", state };
  if (command === "git init") {
    const head = state.head ?? "refs/heads/main";
    return {
      purpose: "Initialize Git tracking in this directory.",
      why: "A symbolic HEAD gives Git a branch name to update when the first commit is written.",
      steps: [before, {
        detail: state.head
          ? "Git reinitializes the repository and preserves its index, objects, and references."
          : "Git initializes the repository and sets HEAD to refs/heads/main. The branch has no tip until the first commit.",
        state: { ...state, head },
        focus: "references",
      }],
    };
  }

  const add = /^git\s+add\s+([^\s]+)$/.exec(command);
  const commit = /^git\s+commit\s+-m\s+(?:"([^"\r\n]*)"|'([^'\r\n]*)')$/.exec(command);
  const branch = /^git\s+branch(?:\s+(\S+))?$/.exec(command);
  const status = /^git\s+status(?:\s+--short)?$/.test(command);
  const diff = /^git\s+diff(?:\s+(\S+)(?:\s+(\S+))?)?$/.exec(command);
  if (!add && !commit && !branch && !status && !diff) throw new Error("Try a command from the suggestions below.");
  if (!state.head) throw new Error("Initialize the repository with git init first.");

  if (status) {
    const output = shortStatus(state);
    return {
      purpose: "See which files changed.",
      why: "Trace shows short status: the first column compares HEAD with the index; the second compares the index with the working copy. A means added, M means modified, D means deleted, and ?? means untracked.",
      steps: [{ detail: output.length ? "Git compares the snapshots and checks for untracked files." : "The working directory and index are clean.", state }],
      output,
      outputLabel: "Short status",
    };
  }

  if (diff) {
    const [, from, to] = diff;
    let comparison: Comparison;
    if (!from) {
      comparison = { from: "Index", to: "Working directory", files: unstagedChanges(state) };
    } else if ((from === "--staged" || from === "--cached") && !to) {
      comparison = { from: "HEAD", to: "Index", files: stagedChanges(state) };
    } else if (to && !from.startsWith("-") && !to.startsWith("-")) {
      comparison = compareCommits(state, from, to);
    } else {
      throw new Error("Try git diff, git diff --staged, or git diff <from> <to>.");
    }
    return {
      purpose: "Compare " + comparison.from + " with " + comparison.to + ".",
      why: !from ? "This shows unstaged edits to indexed files. Use git status to see untracked files."
        : to ? "Comparing two commits shows what changed between their trees."
        : "This shows what the index would contribute to the next commit.",
      steps: [{ detail: "Git compares file contents from the two snapshots.", state }],
      comparison,
    };
  }

  if (branch) {
    const name = branch[1];
    if (!name) {
      const output = localBranches(state).map((entry) => (entry.current ? "* " : "  ") + entry.name);
      return {
        purpose: "List the local branches.",
        why: "The asterisk identifies the branch that HEAD names.",
        steps: [{ detail: output.length ? "Git reads the local branch references." : "No local branch has a commit yet.", state, focus: "history" }],
        output,
      };
    }
    if (!isBranchName(name)) throw new Error("Enter a valid local branch name.");
    const tip = state.refs[state.head];
    if (!tip) throw new Error("Create a commit before branching from HEAD.");
    const ref = "refs/heads/" + name;
    if (Object.hasOwn(state.refs, ref)) throw new Error("That branch already exists.");
    if (Object.keys(state.refs).some((existing) => existing.startsWith(ref + "/") || ref.startsWith(existing + "/"))) {
      throw new Error("That name conflicts with an existing branch path.");
    }
    return {
      purpose: "Create a local branch at the current commit.",
      why: "The new branch keeps pointing to this commit as later commits advance the current branch.",
      steps: [before, {
        detail: "Git writes " + ref + " pointing to " + tip.slice(0, 7) + ". HEAD still names " + state.head.slice("refs/heads/".length) + ".",
        state: { ...state, refs: { ...state.refs, [ref]: tip } },
        focus: "history",
      }],
    };
  }

  if (add) {
    const path = add[1];
    if (!Object.hasOwn(state.workingDirectory, path)) throw new Error("File not found in the working directory.");
    const content = state.workingDirectory[path];
    const id = await objectId("blob", encode.encode(content));
    const existed = Object.hasOwn(state.objects, id);
    const withBlob: RepositoryState = { ...state, objects: { ...state.objects, [id]: { type: "blob", content } } };
    return {
      purpose: "Stage a snapshot of " + path + " for the next commit.",
      why: "The index remembers the staged version even if you edit the working copy again.",
      steps: [before, {
        detail: existed ? "Git reuses the blob with these exact contents." : "Git stores the file contents as a blob and identifies it by its object ID.",
        state: withBlob,
        focus: "objects",
      }, {
        detail: "The index records the path, file mode, and blob ID. Commit history stays the same.",
        state: { ...withBlob, index: { ...state.index, [path]: { mode: "100644", objectId: id } } },
        focus: "index",
      }],
    };
  }

  const message = (commit?.[1] ?? commit?.[2] ?? "").replace(/[ \t]+$/, "");
  if (!message || message.includes("\0")) throw new Error("Enter a non-empty commit message.");
  const entries = Object.entries(state.index).sort(([left], [right]) => left < right ? -1 : Number(left > right));
  if (!entries.length) throw new Error("There are no staged changes. Stage a file with git add first.");
  const tree = await objectId("tree", treeBytes(entries));
  const parentId = state.refs[state.head];
  const parent = parentId ? state.objects[parentId] : undefined;
  if (parent?.type === "commit" && parent.tree === tree) throw new Error("The index matches HEAD. Stage a change before committing.");
  const withTree: RepositoryState = { ...state, objects: { ...state.objects, [tree]: { type: "tree", entries } } };
  const identity = "Trace <trace@example.com> " + Math.floor(now.getTime() / 1000) + " +0000";
  const lines = ["tree " + tree];
  if (parentId) lines.push("parent " + parentId);
  lines.push("author " + identity, "committer " + identity, "", message, "");
  const id = await objectId("commit", encode.encode(lines.join("\n")));
  const withCommit: RepositoryState = {
    ...withTree,
    objects: { ...withTree.objects, [id]: { type: "commit", tree, parent: parentId, message, identity } },
  };

  return {
    purpose: "Record the index as a new commit.",
    why: "A commit captures the staged snapshot. Any newer, unstaged edits stay in the working directory.",
    steps: [before, {
      detail: "Git records the index as a tree. Tree entries map file names and modes to blob IDs.",
      state: withTree,
      focus: "objects",
    }, {
      detail: parentId
        ? "The commit records its tree, parent, author, committer, and message."
        : "The root commit records its tree, author, committer, and message. It has no parent.",
      state: withCommit,
      focus: "objects",
    }, {
      detail: "Git advances the current branch to the new commit. HEAD still names the branch and the index retains its entries.",
      state: { ...withCommit, refs: { ...state.refs, [state.head]: id } },
      focus: "history",
    }],
  };
}
