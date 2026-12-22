import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { RepositoryPreview } from "../components/repository-preview";

const stages = [
  { title: "Execute", detail: "Choose a Git command and try it on a small repository.", example: "git add index.html" },
  { title: "Visualize", detail: "Watch the working directory, index, and object store as Git updates them.", example: "working directory → index" },
  { title: "Understand", detail: "Follow each change and learn how it affects the next command you run.", example: "path → blob" },
];

const features = [
  ["Interactive playground", "Edit files and see how your changes affect the next snapshot."],
  ["Visual commit history", "Follow parent links from the latest commit back to the beginning."],
  ["Git object explorer", "Inspect how blobs, trees, and commits fit together."],
  ["Step-by-step explanations", "Pause on an operation and compare the repository before and after."],
  ["Branches and references", "See where HEAD points and how branch tips move."],
  ["Repeatable experiments", "Reset the workspace and try the same commands with different inputs."],
];

export default function Home() {
  return (
    <main id="content">
      <section className="frame hero" aria-labelledby="hero-title">
        <div>
          <p className="eyebrow">Understand Git, visually.</p>
          <h1 id="hero-title">Git, under<br className="hero-break" /> the hood.</h1>
          <p className="lede">Explore what happens behind every Git command. Understand objects, commits, branches, and the mechanics that make Git work.</p>
          <div className="actions">
            <Link className="button primary" href="/playground">Explore Trace <HugeiconsIcon icon={ArrowRight01Icon} size={17} aria-hidden="true" /></Link>
            <Link className="button secondary" href="#how-it-works">How it works <HugeiconsIcon icon={ArrowDown01Icon} size={17} aria-hidden="true" /></Link>
          </div>
        </div>
        <RepositoryPreview />
      </section>
      <section id="how-it-works" className="frame section" aria-labelledby="workflow-title">
        <h2 id="workflow-title">How it works</h2>
        <ol className="stages">
          {stages.map(({ title, detail, example }) => (
            <li key={title}>
              <code>{example}</code>
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="frame section" aria-labelledby="features-title">
        <h2 id="features-title">Explore the repository</h2>
        <ul className="features">
          {features.map(([title, description]) => (
            <li key={title}><h3>{title}</h3><p>{description}</p></li>
          ))}
        </ul>
      </section>
      <section className="frame final-cta" aria-labelledby="cta-title">
        <h2 id="cta-title">Stop memorizing commands.<br />Start understanding Git.</h2>
        <Link className="button primary" href="/playground">Start exploring <HugeiconsIcon icon={ArrowRight01Icon} size={17} aria-hidden="true" /></Link>
      </section>
    </main>
  );
}
