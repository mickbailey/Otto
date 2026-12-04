import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "../primitives/Icon";
import { cx } from "../primitives";

export type AiPhase = "thinking" | "leaving" | "answer" | "done";

/** Timings in ms from the moment generation starts (the sheet begins entering). */
const LEAVE_AT = 3120;
const ANSWER_AT = 3450;
const DONE_AT = 4310;
const REVEAL_SPREAD = 0.74; // seconds between the first and last word starting

/**
 * Simulates a generated answer. There's no model behind the prototype, so the phases run on timers;
 * with a real request, move to "leaving" when the response arrives and to "done" when it has rendered.
 * `start(key)` begins a run; a key that already finished returns straight to "done".
 */
export function useSimulatedAnswer() {
  const [run, setRun] = useState<{ key: string } | null>(null);
  const [phase, setPhase] = useState<AiPhase>("done");
  const [finished] = useState(() => new Set<string>());
  useEffect(() => {
    if (!run) return;
    const timers = [
      setTimeout(() => setPhase("leaving"), LEAVE_AT),
      setTimeout(() => setPhase("answer"), ANSWER_AT),
      setTimeout(() => { finished.add(run.key); setPhase("done"); }, DONE_AT),
    ];
    return () => timers.forEach(clearTimeout);
  }, [run, finished]);
  const start = (key: string | null) => {
    const fresh = !!key && !finished.has(key);
    setRun(fresh ? { key: key! } : null);
    setPhase(fresh ? "thinking" : "done");
  };
  return { phase, start };
}

/** Wave-like gradients behind a side sheet while an answer is generated. Pass as the sheet's `backdrop`. */
export function AiWaves({ leaving }: { leaving?: boolean }) {
  return (
    <div className={cx("otto-ai-waves", leaving && "is-leaving")} aria-hidden="true">
      {["diagonal", "top", "right", "bottom", "left"].map((w) => <span key={w} className={`otto-ai-wave otto-ai-wave--${w}`} />)}
    </div>
  );
}

export function AiThinking({ leaving }: { leaving?: boolean }) {
  return (
    <div className={cx("otto-ai-thinking", leaving && "is-leaving")} role="status">
      <Icon name="sparkle" size={20} />
      <span>Thinking…</span>
    </div>
  );
}

const countWords = (t: string) => t.split(" ").length;

/**
 * Word-by-word reveal across several pieces of text. Give it every string in reading order, then call
 * `words(i)` to render string i and `delay(i)` to time its container (a list item, so its marker waits too).
 */
export function wordReveal(texts: string[], active: boolean) {
  const offsets = texts.reduce<number[]>((acc, t) => [...acc, acc[acc.length - 1]! + countWords(t)], [0]);
  const total = offsets[texts.length]!;
  const at = (n: number) => `${((n / total) * REVEAL_SPREAD).toFixed(3)}s`;
  return {
    delay: (i: number) => (active ? { className: "otto-ai-word", style: { animationDelay: at(offsets[i]!) } } : {}),
    words: (i: number): ReactNode =>
      active
        ? texts[i]!.split(" ").map((w, n) => <span key={n} className="otto-ai-word" style={{ animationDelay: at(offsets[i]! + n) }}>{w} </span>)
        : texts[i],
  };
}
