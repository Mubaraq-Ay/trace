import type { Metadata } from "next";
import { RepositoryPreview } from "../../components/repository-preview";

export const metadata: Metadata = { title: "Playground preview — Trace" };

export default function Playground() {
  return (
    <main id="content" className="frame playground">
      <h1>Playground preview</h1>
      <p className="lede">See where a file's contents go after you stage it. Try the guided staging demo below.</p>
      <RepositoryPreview />
    </main>
  );
}
