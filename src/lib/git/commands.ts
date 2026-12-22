import { commitEntries, headId, localBranches, moveCurrentBranch, recordReflog, resolveCommit, type IndexEntry, type RepositoryState } from "./repository";

import { compareCommits, shortStatus, stagedChanges, unstagedChanges, type Comparison } from "./changes";

import { mergeRelationship, threeWayMerge, updateFiles } from "./merge";

import { resetSnapshots, restorePath, type ResetMode } from "./undo";

import { fetchOrigin, pushOrigin } from "./remote";

type Focus = "references" | "index" | "objects" | "history" | "working" | "remote";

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
  const switchBranch = /^git\s+switch\s+([^\s-]\S*)$/.exec(command);
  const merge = /^git\s+merge\s+([^\s-]\S*)$/.exec(command);
  const restore = /^git\s+restore\s+(?:(--staged)\s+)?(?:--\s+)?([^\s-]\S*)$/.exec(command);
  const reset = /^git\s+reset(?:\s+--(soft|mixed|hard))?(?:\s+([^\s-]\S*))?$/.exec(command);
  const reflog = /^git\s+reflog(?:\s+show(?:\s+([^\s-]\S*))?)?$/.exec(command);
  const fetch = /^git\s+fetch\s+origin$/.test(command);
  const push = /^git\s+push\s+origin\s+([^\s-]\S*)$/.exec(command);
  if (!add && !commit && !branch && !status && !diff && !switchBranch && !merge && !restore && !reset && !reflog && !fetch && !push) throw new Error("Try a command from the suggestions below.");
  if (!state.head) throw new Error("Initialize the repository with git init first.");

  if (fetch) {
    const next = fetchOrigin(state);
    return {
      purpose: "Fetch commits and references from origin.",
      why: "Remote-tracking refs record the last observed remote tips. Fetch refreshes them without switching branches or integrating changes.",
      steps: [before, {
        detail: "Git stores the objects reachable from origin's branches and updates the matching refs/remotes/origin entries. Local branches, index, and files stay in place.",
        state: next,
        focus: "remote",
      }],
    };
  }

  if (push) {
    const name = push[1];
    const next = pushOrigin(state, name);
    const ref = "refs/heads/" + name;
    return {
      purpose: "Push the local " + name + " branch to origin.",
      why: "A push creates or advances the branch in the remote repository. Git refuses an update that would drop commits from the remote branch.",
      steps: [before, {
        detail: state.origin?.refs[ref] === next.origin.refs[ref]
          ? "The remote branch is already up to date. The local tracking reference points to the pushed commit."
          : "Origin stores the reachable objects and updates its branch. The matching local remote-tracking ref also moves.",
        state: next,
        focus: "remote",
      }],
    };
  }

  if (restore) {
    const [, staged, path] = restore;
    return {
      purpose: "Restore " + path + (staged ? " in the index." : " in the working directory."),
      why: staged ? "Restoring the index from HEAD can unstage changes while keeping your working edits."
        : "Restoring the working copy from the index discards its unstaged edits.",
      steps: [before, {
        detail: staged ? "Git updates the index entry from HEAD. The working file stays as it was."
          : "Git copies the staged contents to the working file. The index and branch tip stay as they were.",
        state: restorePath(state, path, Boolean(staged)),
        focus: staged ? "index" : "working",
      }],
    };
  }

  if (reset) {
    const mode = (reset[1] ?? "mixed") as ResetMode;
    const revision = reset[2] ?? "HEAD";
    const oldTip = headId(state);
    const target = !reset[2] && !oldTip ? undefined : resolveCommit(state, revision);
    const snapshots = resetSnapshots(state, mode, target);
    const withOrigHead = { ...snapshots, origHead: oldTip };
    const next = target ? moveCurrentBranch(withOrigHead, target, "reset: moving to " + revision) : withOrigHead;
    const stepDetail = mode === "soft" ? "A soft reset keeps both the index and the working files."
      : mode === "mixed" ? "A mixed reset replaces the index. Working files keep their contents."
      : "A hard reset replaces the index and tracked working files. Unrelated untracked files remain.";
    return {
      purpose: "Reset the current branch with --" + mode + ".",
      why: "Git retains stored commits. The reflog can help you find a previous tip. It does not record discarded working edits.",
      steps: [before, {
        detail: target ? "The branch now points to " + target.slice(0, 7) + ". " + stepDetail
          : "The branch is still unborn. " + stepDetail,
        state: next,
        focus: mode === "soft" ? "references" : mode === "mixed" ? "index" : "working",
      }],
    };
  }

  if (reflog) {
    const name = reflog[1] ?? "HEAD";
    const ref = name === "HEAD" ? name : "refs/heads/" + name;
    if (name !== "HEAD" && !Object.hasOwn(state.refs, ref)) throw new Error("No local branch named " + name + ".");
    const output = (state.reflogs[ref] ?? []).map(({ id, action }, index) =>
      id.slice(0, 7) + " " + name + "@{" + index + "}: " + action);
    return {
      purpose: "Read the local reflog for " + name + ".",
      why: "Reflog selectors name earlier reference positions, including commits no longer visible on the branch.",
      steps: [{ detail: output.length ? "The newest entry is first." : "There are no recorded movements yet.", state }],
      output,
      outputLabel: "Reflog",
    };
  }

  if (status) {
    const output = shortStatus(state);
    return {
      purpose: "See which files changed.",
      why: "Trace shows short status: the first column compares HEAD with the index; the second compares the index with the working copy. A means added, M means modified, D means deleted, and ?? means untracked. UU and AA mark unresolved paths.",
      steps: [{ detail: output.length ? "Git compares the snapshots and checks for untracked files." : "The working directory and index are clean.", state }],
      output,
      outputLabel: "Short status",
    };
  }

  if (diff) {
    const [, from, to] = diff;
    if (!to && state.merge && Object.keys(state.merge.conflicts).length) {
      throw new Error("Inspect the conflict stages in the index. Stage each resolution before running this diff in Trace.");
    }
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

  if (switchBranch) {
    if (state.merge) throw new Error("Finish the current merge before switching branches.");
    const ref = "refs/heads/" + switchBranch[1];
    const target = state.refs[ref];
    if (!target) throw new Error("No local branch named " + switchBranch[1] + ".");
    return {
      purpose: "Switch the workspace to " + switchBranch[1] + ".",
      why: "Switching changes which branch HEAD names. Git updates the index and working files where the branch snapshots differ.",
      steps: [before, {
        detail: "HEAD now names " + ref + ". The branch tips keep their commit IDs.",
        state: recordReflog(
          { ...updateFiles(state, commitEntries(state, target)), head: ref },
          "HEAD", target, "checkout: moving from " + state.head.slice("refs/heads/".length) + " to " + switchBranch[1],
        ),
        focus: "references",
      }],
    };
  }

  if (merge) {
    if (state.merge) throw new Error("Finish the current merge before starting another.");
    const name = merge[1];
    const localTarget = state.refs["refs/heads/" + name];
    const target = localTarget ?? state.refs["refs/remotes/" + name];
    const current = state.refs[state.head];
    if (!current || !target) throw new Error("Both branches need a commit before merging in Trace.");
    const relationship = mergeRelationship(state, current, target);
    const purpose = "Merge " + name + " into the current branch.";
    if (relationship.kind === "up-to-date") {
      return { purpose, why: "The target commit is already reachable from HEAD.", steps: [{ detail: "Already up to date.", state: { ...state, origHead: current } }] };
    }
    if (stagedChanges(state).length) throw new Error("Commit the staged changes before merging.");
    if (relationship.kind === "fast-forward") {
      const updated = updateFiles(state, commitEntries(state, target));
      return {
        purpose,
        why: "The current commit is an ancestor of the target. The branch advances without making a new commit.",
        steps: [before, {
          detail: "Git updates the files and index and advances the current branch to the existing target commit.",
          state: moveCurrentBranch({ ...updated, origHead: current }, target, "merge " + name + ": Fast-forward"),
          focus: "history",
        }],
      };
    }
    const combined = await threeWayMerge({ ...state, origHead: current }, relationship.base, current, target, name, (content) => objectId("blob", encode.encode(content)));
    if (Object.keys(combined.merge.conflicts).length) {
      return {
        purpose,
        why: "Resolve each marked file in the editor, stage the resolution, and commit to finish the merge.",
        steps: [before, {
          detail: "The merge stopped at a conflict. HEAD stays in place. The index records the available base, current, and incoming blob versions.",
          state: combined,
          focus: "index",
        }],
      };
    }
    const committed = await recordCommit(combined, (localTarget ? "Merge branch '" : "Merge remote-tracking branch '") + name + "'", now, "merge " + name + ": Merge made by the 'ort' strategy.");
    return {
      ...committed,
      purpose,
      why: "Git combines changes from a common base and records both branch tips as parents.",
      steps: [before, { detail: "The changes from both branches combined cleanly in the index.", state: combined, focus: "index" }, ...committed.steps.slice(1)],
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
        state: recordReflog({ ...state, refs: { ...state.refs, [ref]: tip } }, ref, tip, "branch: Created from " + state.head.slice("refs/heads/".length)),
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
    const conflictEntries = state.merge ? { ...state.merge.conflicts } : undefined;
    if (conflictEntries) delete conflictEntries[path];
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
        state: {
          ...withBlob,
          index: { ...state.index, [path]: { mode: "100644", objectId: id } },
          merge: state.merge && conflictEntries ? { ...state.merge, conflicts: conflictEntries } : undefined,
        },
        focus: "index",
      }],
    };
  }

  const message = (commit?.[1] ?? commit?.[2] ?? "").replace(/[ \t]+$/, "");
  if (!message || message.includes("\0")) throw new Error("Enter a non-empty commit message.");
  return recordCommit(state, message, now);
}

async function recordCommit(state: RepositoryState, message: string, now: Date, reflogAction?: string): Promise<CommandResult> {
  if (!state.head) throw new Error("Initialize the repository with git init first.");
  if (state.merge && Object.keys(state.merge.conflicts).length) throw new Error("Stage the resolution for every merge conflict before committing.");
  const before = { detail: "Repository state before the command.", state };
  const entries = Object.entries(state.index).sort(([left], [right]) => left < right ? -1 : Number(left > right));
  if (!entries.length && !state.merge) throw new Error("There are no staged changes. Stage a file with git add first.");
  const tree = await objectId("tree", treeBytes(entries));
  const parentId = state.refs[state.head];
  const parent = parentId ? state.objects[parentId] : undefined;
  if (!state.merge && parent?.type === "commit" && parent.tree === tree) throw new Error("The index matches HEAD. Stage a change before committing.");
  const withTree: RepositoryState = { ...state, objects: { ...state.objects, [tree]: { type: "tree", entries } } };
  const identity = "Trace <trace@example.com> " + Math.floor(now.getTime() / 1000) + " +0000";
  const lines = ["tree " + tree];
  if (parentId) lines.push("parent " + parentId);
  if (state.merge) lines.push("parent " + state.merge.target);
  lines.push("author " + identity, "committer " + identity, "", message, "");
  const id = await objectId("commit", encode.encode(lines.join("\n")));
  const withCommit: RepositoryState = {
    ...withTree,
    objects: { ...withTree.objects, [id]: { type: "commit", tree, parent: parentId, mergeParent: state.merge?.target, message, identity } },
  };

  return {
    purpose: "Record the index as a new commit.",
    why: "A commit captures the staged snapshot. Any newer, unstaged edits stay in the working directory.",
    steps: [before, {
      detail: "Git records the index as a tree. Tree entries map file names and modes to blob IDs.",
      state: withTree,
      focus: "objects",
    }, {
      detail: state.merge ? "The merge commit records both branch tips as parents." : parentId
        ? "The commit records its tree, parent, author, committer, and message."
        : "The root commit records its tree, author, committer, and message. It has no parent.",
      state: withCommit,
      focus: "objects",
    }, {
      detail: "Git advances the current branch to the new commit. HEAD still names the branch and the index retains its entries.",
      state: moveCurrentBranch({ ...withCommit, merge: undefined }, id,
        reflogAction ?? (state.merge ? "commit (merge): " : parentId ? "commit: " : "commit (initial): ") + message),
      focus: "history",
    }],
  };
}
