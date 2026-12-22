import { runCommand } from "./commands";
import { commitEntries, createExampleRepository, editWorkingFile, headId, stagedContent, type RepositoryState } from "./repository";

type Choice = { value: string; label: string };
type Exercise = {
  title: string;
  setup: string;
  command: string;
  question: string;
  choices: Choice[];
  prepare: () => Promise<RepositoryState> | RepositoryState;
  answer: (before: RepositoryState, after: RepositoryState) => { value: string; explanation: string };
};

async function apply(state: RepositoryState, ...commands: string[]) {
  for (const command of commands) {
    const result = await runCommand(state, command);
    state = result.steps[result.steps.length - 1].state;
  }
  return state;
}

const html = "index.html";
const edited = (state: RepositoryState, heading: string) => editWorkingFile(state, html, "<h1>" + heading + "</h1>\n");

async function base() {
  return apply(createExampleRepository(), 'git commit -m "First snapshot"');
}

async function topic() {
  const state = await apply(await base(), "git branch topic", "git switch topic");
  return apply(edited(state, "Topic"), "git add index.html", 'git commit -m "Topic heading"');
}

async function secondOnMain() {
  return apply(edited(await base(), "Second"), "git add index.html", 'git commit -m "Second snapshot"');
}

export const exercises: Exercise[] = [
  {
    title: "Commit after editing a staged file",
    setup: "The index holds the original heading, Hello Git. The working file now says New heading.",
    command: 'git commit -m "Save snapshot"',
    question: "Which heading will the commit's tree point to?",
    choices: [{ value: "Hello Git", label: "Hello Git" }, { value: "New heading", label: "New heading" }],
    prepare: () => edited(createExampleRepository(), "New heading"),
    answer: (_, after) => {
      const entry = commitEntries(after, headId(after))[html];
      const content = stagedContent(after, entry) ?? "";
      const heading = content.replace(/^<h1>|<\/h1>\n$/g, "");
      return { value: heading, explanation: "The tree points to the indexed blob containing " + heading + ". The working file still says New heading." };
    },
  },
  {
    title: "Switch to another branch",
    setup: "HEAD names topic, whose last commit says Topic. The last commit on main says Hello Git. There are no local edits to the tracked file.",
    command: "git switch main",
    question: "What will HEAD name, and what heading will the working file contain?",
    choices: [
      { value: "main:original", label: "main · Hello Git" },
      { value: "main:topic", label: "main · Topic" },
      { value: "topic:topic", label: "topic · Topic" },
    ],
    prepare: topic,
    answer: (_, after) => {
      const branch = after.head?.slice("refs/heads/".length);
      const original = after.workingDirectory[html].includes("Hello Git");
      return { value: branch + ":" + (original ? "original" : "topic"),
        explanation: "HEAD now names " + branch + ". Git updated the index and working file to match the target branch, so the heading is " + (original ? "Hello Git." : "Topic.") };
    },
  },
  {
    title: "Merge two edits to the same line",
    setup: "Both branches changed the same heading from Hello Git. On main it says Main. On topic it says Topic.",
    command: "git merge topic",
    question: "What will happen to the current branch tip and the index?",
    choices: [
      { value: "advanced", label: "The branch advances and the index takes the incoming version." },
      { value: "conflict", label: "The branch stays at its commit and the index records a conflict." },
      { value: "unchanged", label: "Git reports that main is already up to date." },
    ],
    prepare: async () => {
      const state = await apply(await topic(), "git switch main");
      return apply(edited(state, "Main"), "git add index.html", 'git commit -m "Main heading"');
    },
    answer: (before, after) => {
      const conflict = after.merge?.conflicts[html];
      const value = conflict ? "conflict" : headId(before) !== headId(after) ? "advanced" : "unchanged";
      return { value, explanation: conflict
        ? "The current tip stayed at " + headId(after)?.slice(0, 7) + ". The index records the base, current, and incoming blobs while the working file shows conflict markers."
        : "The command finished without recording a conflict." };
    },
  },
  {
    title: "Move the branch with a soft reset",
    setup: "The first commit says Hello Git. The second says Second. The index and working file match the second commit.",
    command: "git reset --soft HEAD^",
    question: "Which parts will still contain the second heading after the reset?",
    choices: [
      { value: "both", label: "The index and the working file" },
      { value: "working", label: "Only the working file" },
      { value: "neither", label: "Neither the index nor the working file" },
    ],
    prepare: secondOnMain,
    answer: (_, after) => {
      const inIndex = stagedContent(after, after.index[html])?.includes("Second");
      const inWorking = after.workingDirectory[html].includes("Second");
      return { value: inIndex && inWorking ? "both" : inWorking ? "working" : "neither",
        explanation: "The branch moved back to the first commit. A soft reset preserves both the index and working file, so the second heading is still staged." };
    },
  },
  {
    title: "Recover a commit from the reflog",
    setup: "A soft reset moved main from the second commit back to the first. The reflog's most recent entry records that reset.",
    command: "git reset --soft HEAD@{1}",
    question: "Where will main point afterward?",
    choices: [{ value: "first", label: "The first commit" }, { value: "second", label: "The second commit" }],
    prepare: async () => apply(await secondOnMain(), "git reset --soft HEAD^"),
    answer: (before, after) => {
      const value = headId(before) === headId(after) ? "first" : "second";
      return { value, explanation: "HEAD@{1} selects the previous reflog entry, which records the second commit. The branch now points to " + headId(after)?.slice(0, 7) + "." };
    },
  },
];
