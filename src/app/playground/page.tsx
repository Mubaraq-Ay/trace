import type { Metadata } from "next";
import { PlaygroundWorkspace } from "../../components/playground-workspace";
import { RepositoryPreview } from "../../components/repository-preview";

export const metadata: Metadata = { title: "Playground — Trace" };

export default function Playground() {
  return (
    <main id="content" className="frame playground">
      <h1>Playground</h1>
      <p className="lede">Try a command and step through the repository changes. Edit index.html before your first commit to see which version Git records.</p>
      <PlaygroundWorkspace />
      <details className="mt-5 rounded-lg border border-line bg-panel p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Try it: leave a branch at an earlier commit</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
          <li>Reset the workspace and run <code>git commit -m "First snapshot"</code>.</li>
          <li>Run <code>git branch lesson</code> and finish stepping through the command.</li>
          <li>Edit <code>index.html</code>, run <code>git add index.html</code>, and then run <code>git commit -m "Update page"</code>.</li>
          <li>Run <code>git branch</code> and see which branch has the asterisk. In the graph, compare where <code>main</code> and <code>lesson</code> point.</li>
        </ol>
      </details>
      <section className="mt-10" aria-labelledby="walkthrough-title">
        <h2 id="walkthrough-title" className="text-2xl">How staging works</h2>
        <RepositoryPreview />
      </section>
    </main>
  );
}
