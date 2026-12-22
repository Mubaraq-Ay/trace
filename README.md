# Trace

**See what happens beneath the surface of Git.**

Trace is an interactive Git playground. Run a simulated command, step through its effects, and follow links between branches, commits, trees, and blobs. The simulation runs entirely in your browser and keeps its own workspace.

## Run locally

From the repository root, use Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open [the playground](http://localhost:3000/playground) or the [in-app guide](http://localhost:3000/guide). On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution is disabled.

## Try your first commit

Enter these Git commands in the **playground command field**.

1. Choose **Start from scratch**, run `git init`, and finish the walkthrough.
2. Run `git add index.html`. Choose **Show result**, then edit the heading in the working file.
3. Run `git commit -m "First snapshot"`. In **Commit history**, select the branch tip, follow **Tree**, and open the blob for `index.html`. It contains the heading you staged.
4. Run `git diff` to see the newer heading in the working directory. Use **Reset workspace** to return to the starter example.

Use **Next step**, **Play steps**, or **Compare before and after** to inspect an operation before moving on.

## Verify changes

```sh
npm run build
npm run typecheck
```


## Playground commands

| Command | What Trace models |
| --- | --- |
| `git init` | Initialize the workspace with symbolic `HEAD` pointing at `refs/heads/main`. |
| `git add <file>` | Record a blob and update the index entry for the named starter file. |
| `git commit -m "message"` | Build a tree from the index, write a commit, and advance the current branch. |
| `git status` or `git status --short` | Show staged changes, unstaged changes, and untracked paths in short format. |
| `git diff` | Compare the index with tracked working files. |
| `git diff --staged` | Compare the index with HEAD, or an empty tree before the first commit. |
| `git diff <from> <to>` | Compare two commit trees. Use branch names, commit IDs, `HEAD`, or `HEAD^`. |
| `git branch` | List local branch references and mark the current branch. |
| `git branch <name>` | Create a branch at the current commit. |
| `git switch <branch>` | Switch symbolic HEAD to an existing branch and reconcile the index and working files. |
| `git merge <branch>` | Recognize already-merged history, fast-forward, or combine two branch tips with a common base. |

The sandbox provides two editable UTF-8 files in the repository root. It supports one file per add command and single-line quoted commit messages. The simulation uses standard Git object serialization with SHA-1 object IDs, a fixed example identity, and UTC timestamps. Use HTTPS or localhost for the browser's Web Crypto API.

The playground models a local repository in browser memory. Closing or reloading the page starts a fresh example. File creation, nested paths, deletion, detached HEAD, merge options, hooks, real network remotes, and other command options are outside the current command set. Playback presents conceptual steps through a command's effects. Real Git manages details such as index locks and on-disk storage separately.

Trace teaches text merges with a single common base. Its line comparison and conflict hunk boundaries can differ from Git's merge strategy. For a conflict, edit the marked file, stage it with `git add <file>`, then run `git commit -m "Resolve merge"`. The index view exposes the available stages and the two parent links appear in the history. Reset the workspace to start the exercise over.

## Undo and recovery

| Command | Effect |
| --- | --- |
| `git restore <file>` | Replace the working file with the indexed version. |
| `git restore --staged <file>` | Restore the index entry from HEAD while preserving the working file. |
| `git reset [--soft\|--mixed\|--hard] [<commit>]` | Move the current branch. Soft preserves the index and working files, mixed replaces the index, and hard also replaces tracked working files. The default mode is mixed. |
| `git reflog` or `git reflog show <branch>` | Show the local HEAD or branch log in newest-first order. |

Trace supports `HEAD@{n}`, branch reflog selectors such as `main@{1}`, and `ORIG_HEAD` as commit targets. The reflog can recover the position of commits. It does not store working edits that were never recorded. Restore supports one literal path at a time.

## Inspect linked objects

Select a branch label in the commit graph to inspect its tip. Follow **Tree** to see the snapshot's paths and modes, then select the blob for a path to read its contents. Commit details also link to each parent, and index entries link directly to their staged blobs. The explorer shows objects from the selected walkthrough step.

## Prediction exercises

Under **Predict what Git will do**, choose an exercise, select an answer, and run the example. The exercise uses the same simulator as the playground and starts from its own prepared state. Read the outcome, step through the command, or use **Try again** to reset the exercise.

## Practice with a simulated remote

Add the empty simulated `origin` in the workspace. Commit on `main`, then run `git push origin main`. Select **Simulate collaborator commit** to advance the remote branch from a separate checkout. Compare the remote tip with the local `origin/main` tracking ref.

- `git fetch origin` copies the objects reachable from origin's branch tips and refreshes local tracking refs. It leaves local branches and working files in place.
- `git merge origin/main` integrates the fetched tip into the current branch.
- `git push origin <branch>` creates or fast-forwards the same branch on origin and refreshes its local tracking ref. A non-fast-forward push is rejected.

The simulation keeps both repositories in memory. It models branch references and reachable objects without modeling network negotiation, tags, force pushes, or authentication.

## Floating Trace cat

Drag the cat with a mouse or finger. Hover, tap, or press Enter or Space with keyboard focus to wave. Use the arrow keys to move it, or hold Shift to move farther. Press Escape to hide the cat, and use **Show cat** in the header to restore it. Trace remembers its position and visibility in this browser.

## Code layout

- `src/lib/git/repository.ts` defines repository state and read helpers.
- `src/lib/git/commands.ts` produces command results and repository snapshots.
- `src/components/playground-workspace.tsx` applies the final state and renders the selected playback snapshot.

