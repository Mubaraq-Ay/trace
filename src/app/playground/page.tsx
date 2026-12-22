import type { Metadata } from "next";
import { PlaygroundWorkspace } from "../../components/playground-workspace";
import { RepositoryPreview } from "../../components/repository-preview";

export const metadata: Metadata = { title: "Playground — Trace" };

export default function Playground() {
  return (
    <main id="content" className="frame playground">
      <h1>Playground</h1>
      <p className="lede">Edit a file and compare it with the snapshot Git has staged. The example starts with one staged file and an empty commit history.</p>
      <PlaygroundWorkspace />
      <section className="mt-10" aria-labelledby="walkthrough-title">
        <h2 id="walkthrough-title" className="text-2xl">How staging works</h2>
        <RepositoryPreview />
      </section>
    </main>
  );
}
