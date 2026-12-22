import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to use Trace",
  description: "Run a Git command, inspect the repository changes, and practice with the Trace playground.",
};

const topics = [
  ["quickstart", "Quickstart"],
  ["first-commit", "Your first commit"],
  ["read-the-workspace", "Read the workspace"],
  ["practice", "Practice and reset"],
  ["commands", "Command reference"],
  ["scope", "Simulation scope"],
];

const stagingSteps = [
  ["git init", "Start with symbolic HEAD pointing to main. The branch has no commit yet."],
  ["git add index.html", "Stage the original file. Expand its index entry to see the blob ID and contents."],
  ["git commit -m \"First snapshot\"", "Before running this, edit the heading in the working directory. The commit records the original staged heading."],
  ["git diff", "Compare the index with the working file. The newer heading appears as an unstaged edit."],
];

const commandGroups = [
  {
    title: "Start and save work",
    commands: [
      ["git init", "Initialize the workspace. The example uses main as the initial branch."],
      ["git add <file>", "Stage a snapshot of one working file."],
      ['git commit -m "message"', "Write a commit from the index and advance the current branch."],
    ],
  },
  {
    title: "Inspect changes",
    commands: [
      ["git status · git status --short", "List staged, unstaged, and untracked paths. Trace shows short format for both forms."],
      ["git diff", "Compare the index with tracked working files. Untracked files appear in status."],
      ["git diff --staged · git diff --cached", "Compare HEAD with the index. Before the first commit, the baseline is empty."],
      ["git diff <from> <to>", "Compare two commit trees, for example git diff HEAD^ HEAD."],
    ],
  },
  {
    title: "Branch and merge",
    commands: [
      ["git branch", "List local branches. An asterisk marks the current branch."],
      ["git branch <name>", "Create a branch pointing to the current commit."],
      ["git switch <branch>", "Make an existing local branch current and reconcile its files with the workspace."],
      ["git merge <branch>", "Integrate a local branch or a remote-tracking ref such as origin/main."],
    ],
  },
  {
    title: "Undo and recover",
    commands: [
      ["git restore <file>", "Replace the working file with the version in the index."],
      ["git restore --staged <file>", "Restore an index entry from HEAD and keep the working file."],
      ["git reset [--soft | --mixed | --hard] [<commit>]", "Move the current branch. Soft keeps the index and files. Mixed replaces the index and is the default. Hard also replaces tracked working files."],
      ["git reflog · git reflog show [<branch>]", "Inspect the recent positions of HEAD or a local branch."],
    ],
  },
  {
    title: "Use a simulated remote",
    commands: [
      ["git fetch origin", "Copy reachable objects and update remote-tracking refs such as origin/main."],
      ["git push origin <branch>", "Create or advance the same branch on origin. Trace rejects non-fast-forward updates."],
    ],
  },
];

export default function Guide() {
  return (
    <main id="content" className="frame py-12 sm:py-16">
      <header>
        <h1 className="text-[clamp(2.7rem,6vw,4.5rem)]">How to use Trace</h1>
        <p className="lede">Run a command, inspect what Git changed, and test your understanding in the playground.</p>
        <Link href="/playground" className="button primary mt-5">Open playground</Link>
      </header>

      <div className="mt-10 grid gap-8 layout:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] layout:gap-12">
        <nav aria-label="On this page" className="self-start rounded-lg border border-line bg-panel p-4 layout:sticky layout:top-5">
          <p className="text-sm font-semibold">On this page</p>
          <ul className="mt-2 grid gap-y-2 text-sm sm:grid-cols-2 layout:grid-cols-1">
            {topics.map(([id, title]) => (
              <li key={id}><a className="text-muted underline-offset-4 hover:text-accent hover:underline" href={"#" + id}>{title}</a></li>
            ))}
          </ul>
        </nav>

        <article className="min-w-0 max-w-3xl space-y-10 text-sm leading-relaxed sm:text-base">
          <section id="quickstart" className="scroll-mt-5" aria-labelledby="quickstart-title">
            <h2 id="quickstart-title" className="text-3xl">Quickstart</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-muted">
              <li>Open the <Link href="/playground" className="text-accent underline">playground</Link>. The starting example already has <code>index.html</code> in the index and no commits.</li>
              <li>Type a command in <strong>Git command</strong> or select a suggestion to fill it in. Choose <strong>Run command</strong>.</li>
              <li>Use <strong>Next step</strong> or <strong>Play steps</strong> to watch the changes. Pause or go back to inspect a snapshot. Choose <strong>Show result</strong> to continue editing or run another command.</li>
              <li>Expand <strong>Compare before and after</strong> to see what the command changed across the workspace.</li>
            </ol>
          </section>

          <section id="first-commit" className="scroll-mt-5 border-t border-line pt-8" aria-labelledby="first-commit-title">
            <h2 id="first-commit-title" className="text-3xl">Your first commit</h2>
            <p className="mt-3 text-muted">Choose <strong>Start from scratch</strong> to keep the starter files and begin with an uninitialized directory. Finish each command’s walkthrough before running the next.</p>
            <ol className="mt-4 grid gap-2">
              {stagingSteps.map(([command, instruction]) => (
                <li key={command} className="rounded-md border border-line bg-panel p-3">
                  <code className="text-accent wrap-anywhere">{command}</code>
                  <p className="mt-1 text-muted">{instruction}</p>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-muted">In <strong>Commit history</strong>, select the branch tip, follow <strong>Tree</strong>, and open the blob for <code>index.html</code> to read the committed version.</p>
          </section>

          <section id="read-the-workspace" className="scroll-mt-5 border-t border-line pt-8" aria-labelledby="workspace-guide-title">
            <h2 id="workspace-guide-title" className="text-3xl">Read the workspace</h2>
            <dl className="mt-4 grid gap-4">
              <div><dt className="font-semibold">Working directory and staging area</dt><dd className="text-muted">The editor shows your current file. An index entry records a path, mode, and blob ID. Editing the file again leaves that entry pointing at the previous version until you stage it again.</dd></div>
              <div><dt className="font-semibold">Status and diffs</dt><dd className="text-muted">In short status, the first column reports index changes relative to HEAD. The second reports working changes relative to the index. <code>??</code> marks an untracked file. In a visual diff, <code>−</code> marks content from the earlier snapshot and <code>+</code> marks content in the later snapshot.</dd></div>
              <div><dt className="font-semibold">Commit history and objects</dt><dd className="text-muted">A branch label points to its tip commit. <code>HEAD → main</code> means HEAD names main. Follow a commit’s tree, blobs, or parents in the object explorer. During playback, the explorer shows the objects available in the selected step.</dd></div>
              <div><dt className="font-semibold">Remote repository</dt><dd className="text-muted">Enable <strong>Add simulated origin</strong>, then push the first commit on main. <strong>Simulate collaborator commit</strong> advances the remote. Fetch updates the local tracking ref <code>origin/main</code>. Merge it to integrate the fetched changes into your current branch.</dd></div>
            </dl>
          </section>

          <section id="practice" className="scroll-mt-5 border-t border-line pt-8" aria-labelledby="practice-title">
            <h2 id="practice-title" className="text-3xl">Practice and reset</h2>
            <ul className="mt-4 space-y-3 text-muted">
              <li><strong>Predict what Git will do.</strong> Choose an exercise, select an answer, and choose <strong>Run prediction</strong>. The exercise runs in a separate example repository. Use <strong>Try again</strong> to repeat it.</li>
              <li><strong>Reset workspace.</strong> Restore the starting example with one staged file. Use <strong>Start from scratch</strong> to try initialization. Reloading also starts a fresh example.</li>
              <li><strong>Move the Trace cat.</strong> Drag it with a mouse or finger, or focus it and press the arrow keys. Hover, tap, or press Enter or Space to wave. Press Escape to hide it and use <strong>Show cat</strong> to bring it back.</li>
            </ul>
          </section>

          <section id="commands" className="scroll-mt-5 border-t border-line pt-8" aria-labelledby="commands-title">
            <h2 id="commands-title" className="text-3xl">Command reference</h2>
            <p className="mt-3 text-muted">Substitute real names for placeholders such as <code>&lt;file&gt;</code>. Brackets mark optional arguments.</p>
            {commandGroups.map(({ title, commands }) => (
              <section key={title} className="mt-6">
                <h3 className="font-semibold">{title}</h3>
                <dl className="mt-2 divide-y divide-line rounded-md border border-line bg-panel">
                  {commands.map(([command, effect]) => (
                    <div key={command} className="grid min-w-0 gap-1 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-4">
                      <dt className="text-sm wrap-anywhere text-accent">
                        {command.split(" · ").map((form) => <code key={form} className="block">{form}</code>)}
                      </dt>
                      <dd className="text-sm text-muted">{effect}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
            <p className="mt-4 text-sm text-muted">Commit targets can include branch names, commit IDs, <code>HEAD</code>, <code>HEAD^</code>, <code>ORIG_HEAD</code>, and selectors like <code>HEAD@{'{1}'}</code>. A hard reset can discard working edits. The reflog helps you recover earlier commit positions.</p>
          </section>

          <section id="scope" className="scroll-mt-5 border-t border-line pt-8" aria-labelledby="scope-title">
            <h2 id="scope-title" className="text-3xl">Simulation scope</h2>
            <p className="mt-3 text-muted">Trace runs in your browser with two editable root-level text files, single-line quoted commit messages, and an optional in-memory remote. The walkthroughs model changes to Git’s snapshots and references. Merge exercises use a single common base, and conflict marker placement can differ from Git’s.</p>
            <p className="mt-3 text-muted">Trace supports the forms listed above. Local filesystem access, real remote connections, and Git’s other command options are outside the sandbox.</p>
          </section>
        </article>
      </div>
    </main>
  );
}
