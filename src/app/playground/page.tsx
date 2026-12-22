import type { Metadata } from "next";
import { PlaygroundWorkspace } from "../../components/playground-workspace";
import { RepositoryPreview } from "../../components/repository-preview";

import { PredictionExercises } from "../../components/prediction-exercises";

export const metadata: Metadata = { title: "Playground — Trace" };

export default function Playground() {
  return (
    <main id="content" className="frame playground">
      <h1>Playground</h1>
      <p className="lede">Try a command and step through the repository changes. Edit index.html before your first commit to see which version Git records.</p>
      <PlaygroundWorkspace />
      <PredictionExercises />
      <details className="mt-5 rounded-lg border border-line bg-panel p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Try it: commit a file you edited after staging</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
          <li>Reset the workspace. The index already holds the original <code>index.html</code>.</li>
          <li>Edit the heading in <code>index.html</code>. Predict which heading the first commit will capture.</li>
          <li>Run <code>git commit -m "First snapshot"</code> and step through the tree and commit creation.</li>
          <li>Compare the working copy with the index entry, then expand the tree in the object store to see its blob ID.</li>
        </ol>
        <details className="mt-3">
          <summary className="cursor-pointer text-accent">Reveal answer</summary>
          <p className="mt-1 text-muted">The commit captures the original heading. The tree points to the blob already in the index. The newer heading stays in the working copy until you stage it.</p>
        </details>
      </details>
      <details className="mt-5 rounded-lg border border-line bg-panel p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Try it: leave a branch at an earlier commit</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
          <li>Reset the workspace and run <code>git commit -m "First snapshot"</code>.</li>
          <li>Run <code>git branch lesson</code> and finish stepping through the command.</li>
          <li>Edit <code>index.html</code>, run <code>git add index.html</code>, and then run <code>git commit -m "Update page"</code>.</li>
          <li>Predict which branch moved. Run <code>git branch</code>, then check the graph and the asterisk in the branch listing.</li>
        </ol>
      </details>
      <details className="mt-5 rounded-lg border border-line bg-panel p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Try it: merge two edits to the same line</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
          <li>Reset, commit the staged file, run <code>git branch topic</code>, and switch with <code>git switch topic</code>.</li>
          <li>Change the heading in <code>index.html</code>, stage it, and commit. Then run <code>git switch main</code>.</li>
          <li>Give the heading a different value, stage it, commit, and run <code>git merge topic</code>.</li>
          <li>Inspect the index stages and choose the final heading in the editor. Remove the conflict markers, stage the file, and commit to see both parents in the graph.</li>
        </ol>
      </details>
      <details className="mt-5 rounded-lg border border-line bg-panel p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Try it: recover an earlier branch tip</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
          <li>Reset the workspace and commit the staged file with <code>git commit -m "First snapshot"</code>.</li>
          <li>Edit <code>index.html</code>, stage it, and create a second commit.</li>
          <li>Run <code>git reset --soft HEAD^</code>. Check the history and the index. Which one still contains the second version?</li>
          <li>Run <code>git reflog</code>, then <code>git reset --soft HEAD@{1}</code> to move the branch back to the second commit.</li>
        </ol>
        <p className="mt-2 text-muted">The reflog records commit positions. Working edits discarded by restore or a hard reset may be lost.</p>
      </details>
      <details className="mt-5 rounded-lg border border-line bg-panel p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Try it: fetch a collaborator’s commit</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
          <li>Reset the workspace, add a simulated origin, and make your first commit on <code>main</code>.</li>
          <li>Run <code>git push origin main</code>, then select <strong>Simulate collaborator commit</strong>. Check which of the three tips moved.</li>
          <li>Run <code>git fetch origin</code>. Inspect the new <code>origin/main</code> tip in the graph and compare it with local <code>main</code>.</li>
          <li>Run <code>git merge origin/main</code> to update local <code>main</code> and bring the collaborator’s file into the workspace.</li>
        </ol>
      </details>
      <section className="mt-10" aria-labelledby="walkthrough-title">
        <h2 id="walkthrough-title" className="text-2xl">How staging works</h2>
        <RepositoryPreview />
      </section>
    </main>
  );
}
