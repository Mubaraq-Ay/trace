"use client";

import { useState, type FormEvent } from "react";
import { exercises } from "../lib/git/exercises";
import { runCommand, type CommandResult } from "../lib/git/commands";
import { CommandWalkthrough } from "./command-walkthrough";

export function PredictionExercises() {
  const [selected, setSelected] = useState(0);
  const exercise = exercises[selected];

  return (
    <section className="mt-10" aria-labelledby="prediction-title">
      <h2 id="prediction-title" className="text-2xl">Predict what Git will do</h2>
      <p className="mt-2 text-sm text-muted">Make a prediction, then run the command in a separate example repository.</p>
      <div className="mt-4 rounded-xl border border-line bg-panel p-4 sm:p-5">
        <label htmlFor="prediction-exercise" className="block text-sm font-semibold">Exercise</label>
        <select id="prediction-exercise" className="mt-2 w-full rounded-md border border-line bg-terminal px-3 py-2 text-sm sm:w-auto"
          value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
          {exercises.map(({ title }, index) => <option key={title} value={index}>{title}</option>)}
        </select>
        <Prediction key={selected} exercise={exercise} />
      </div>
    </section>
  );
}

function Prediction({ exercise }: { exercise: (typeof exercises)[number] }) {
  const [choice, setChoice] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState<{ result: CommandResult; value: string; explanation: string }>();
  const [step, setStep] = useState(0);

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice || running || attempt) return;
    setRunning(true);
    setError("");
    try {
      const start = await exercise.prepare();
      const result = await runCommand(start, exercise.command);
      const end = result.steps[result.steps.length - 1].state;
      setAttempt({ result, ...exercise.answer(start, end) });
      setStep(0);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The exercise could not run.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mt-4 min-w-0">
      <p className="text-sm text-muted">{exercise.setup}</p>
      <p className="mt-3 rounded border border-line bg-terminal p-2 font-mono text-sm wrap-anywhere">{exercise.command}</p>
      <form className="mt-4" onSubmit={run}>
        <fieldset disabled={running || Boolean(attempt)}>
          <legend className="mb-2 font-semibold">{exercise.question}</legend>
          <div className="grid gap-2">
            {exercise.choices.map((option) => (
              <label key={option.value} className="flex cursor-pointer items-start gap-2 rounded border border-line px-3 py-2 text-sm has-checked:border-highlight-line has-checked:bg-highlight">
                <input type="radio" name="prediction" className="mt-1 accent-accent" value={option.value} checked={choice === option.value} onChange={() => setChoice(option.value)} />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        {attempt ? (
          <button type="button" className="button secondary mt-3 cursor-pointer" onClick={() => { setAttempt(undefined); setChoice(""); }}>Try again</button>
        ) : (
          <button type="submit" disabled={!choice || running} className="button primary mt-3 cursor-pointer disabled:opacity-60">{running ? "Running…" : "Run prediction"}</button>
        )}
      </form>
      {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
      {attempt && (
        <>
          <div role="status" className="mt-4 rounded border border-highlight-line bg-highlight p-3 text-sm">
            <p className="font-semibold">{choice === attempt.value ? "Prediction matched." : "Here’s what Git did."}</p>
            <p className="mt-1">{attempt.explanation}</p>
          </div>
          <CommandWalkthrough command={exercise.command} result={attempt.result} stepIndex={step} onStep={setStep} />
        </>
      )}
    </div>
  );
}
