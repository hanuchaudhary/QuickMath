import { useEffect, useState } from "react";
import type { GameAnswer, PublicQuestion } from "@quickmath/common";
import { cn } from "@/lib/utils";

type BoardProps = {
  question: PublicQuestion;
  onAnswer: (answer: GameAnswer) => void;
  shakeKey: number;
};

const tile =
  "rounded-xl border border-b-4 font-display tracking-wide transition active:translate-y-0.5 active:border-b-2 cursor-pointer";

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="font-display text-2xl uppercase text-muted-foreground">{children}</p>;
}

function NumberEntry({
  placeholder,
  onSubmit,
  shakeKey,
  resetKey,
}: {
  placeholder: string;
  onSubmit: (raw: string) => void;
  shakeKey: number;
  resetKey: string;
}) {
  const [value, setValue] = useState("");

  useEffect(() => setValue(""), [resetKey]);

  return (
    <input
      autoFocus
      key={`s-${shakeKey}`}
      inputMode="numeric"
      value={value}
      placeholder={placeholder}
      onChange={(e) => setValue(e.target.value.replace(/[^\d-]/g, ""))}
      onKeyDown={(e) => {
        if (e.key === "Enter" && value.trim() !== "") onSubmit(value.trim());
      }}
      className={cn(
        "h-14 w-full max-w-sm rounded-lg border border-b-4 border-neutral-700 bg-background text-center font-display text-3xl tracking-[0.2em] text-white outline-none placeholder:text-base placeholder:tracking-normal placeholder:text-muted-foreground focus:border-white/40",
        shakeKey ? "shake" : "",
      )}
    />
  );
}

export function HigherLowerBoard({ question, onAnswer, shakeKey }: BoardProps) {
  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-6">
      <Heading>{question.prompt}</Heading>
      <div key={`s-${shakeKey}`} className={cn("grid w-full grid-cols-2 gap-4", shakeKey && "shake")}>
        {question.options?.map((option, index) => (
          <button
            key={`${question.id}-${index}`}
            type="button"
            onClick={() => onAnswer(index)}
            className={cn(
              tile,
              "pop-in grid h-36 place-items-center border-neutral-600 bg-secondary text-4xl text-white hover:border-red-300 hover:bg-red-400 hover:text-secondary sm:text-5xl",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MissingNumberBoard({ question, onAnswer, shakeKey }: BoardProps) {
  const terms = (question.prompt ?? "").split(", ");
  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-8">
      <Heading>Fill the gap</Heading>
      <div key={`q-${question.id}`} className="flex flex-wrap justify-center gap-2">
        {terms.map((term, index) => (
          <span
            key={index}
            style={{ animationDelay: `${index * 50}ms` }}
            className={cn(
              "pop-in grid min-w-16 place-items-center rounded-xl border border-b-4 px-3 py-3 font-display text-4xl",
              term === "?"
                ? "border-red-300 bg-red-400 text-secondary"
                : "border-neutral-600 bg-secondary text-white",
            )}
          >
            {term}
          </span>
        ))}
      </div>
      <NumberEntry
        placeholder="TYPE THE MISSING NUMBER"
        resetKey={String(question.id)}
        shakeKey={shakeKey}
        onSubmit={(raw) => onAnswer(Number(raw))}
      />
    </div>
  );
}

export function NumberRecallBoard({ question, onAnswer, shakeKey }: BoardProps) {
  if (question.phase === "memorize") {
    return (
      <div className="relative z-10 flex flex-col items-center gap-6">
        <Heading>Lock it in</Heading>
        <p key={`q-${question.id}`} className="pop-in font-display text-7xl tracking-[0.25em] text-green-400 sm:text-8xl">
          {question.sequence?.join("")}
        </p>
      </div>
    );
  }
  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-6">
      <Heading>Type the {question.target} digits</Heading>
      <NumberEntry
        placeholder="WHAT DID YOU SEE?"
        resetKey={`${question.id}-${question.phase}`}
        shakeKey={shakeKey}
        onSubmit={(raw) => onAnswer(raw.replace(/\D/g, "").split("").map(Number))}
      />
    </div>
  );
}

export function EchoGridBoard({ question, onAnswer, shakeKey }: BoardProps) {
  const size = question.grid?.size ?? 3;
  const target = question.target ?? 0;
  const memorize = question.phase === "memorize";
  const [lit, setLit] = useState<number | null>(null);
  const [picked, setPicked] = useState<number[]>([]);

  useEffect(() => {
    setPicked([]);
    if (!memorize || !question.sequence?.length) {
      setLit(null);
      return;
    }
    const sequence = question.sequence;
    const total = Math.max((question.phaseEndsAt ?? Date.now()) - Date.now() - 300, 300);
    const step = total / sequence.length;
    const timers = sequence.flatMap((cell, i) => [
      window.setTimeout(() => setLit(cell), i * step),
      window.setTimeout(() => setLit(null), i * step + step * 0.7),
    ]);
    return () => timers.forEach(window.clearTimeout);
  }, [memorize, question.id, question.phaseEndsAt, question.sequence]);

  useEffect(() => {
    if (shakeKey) setPicked([]);
  }, [shakeKey]);

  function tap(cell: number) {
    if (memorize || picked.length >= target) return;
    const next = [...picked, cell];
    setPicked(next);
    setLit(cell);
    window.setTimeout(() => setLit((current) => (current === cell ? null : current)), 180);
    if (next.length === target) onAnswer(next);
  }

  return (
    <div className="relative z-10 flex flex-col items-center gap-5">
      <Heading>{memorize ? "Watch the order" : `Repeat it · ${picked.length}/${target}`}</Heading>
      <div
        key={`s-${shakeKey}`}
        className={cn("grid gap-2", shakeKey && "shake")}
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: size * size }, (_, cell) => (
          <button
            key={cell}
            type="button"
            disabled={memorize}
            onClick={() => tap(cell)}
            className={cn(
              "size-20 rounded-xl border border-b-4 transition-colors sm:size-24",
              lit === cell
                ? "border-green-300 bg-green-400"
                : "border-neutral-700 bg-secondary hover:border-white/25",
              memorize && "cursor-default",
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function ColorClashBoard({ question, onAnswer, shakeKey }: BoardProps) {
  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-8">
      <Heading>Tap the ink, not the word</Heading>
      <p
        key={`q-${question.id}`}
        className="pop-in font-display text-8xl tracking-wider sm:text-9xl"
        style={{ color: question.color }}
      >
        {question.prompt}
      </p>
      <div key={`s-${shakeKey}`} className={cn("grid w-full grid-cols-2 gap-3", shakeKey && "shake")}>
        {question.options?.map((option, index) => (
          <button
            key={`${question.id}-${index}`}
            type="button"
            onClick={() => onAnswer(index)}
            className={cn(tile, "flex h-16 items-center gap-3 border-neutral-600 bg-secondary px-4 text-2xl text-white hover:border-white/40")}
          >
            <span className="size-6 shrink-0 rounded-full border-2 border-black/30" style={{ backgroundColor: option.color }} />
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function OddOneOutBoard({ question, onAnswer, shakeKey }: BoardProps) {
  const size = question.grid?.size ?? 4;
  return (
    <div className="relative z-10 flex flex-col items-center gap-5">
      <Heading>Spot the odd one</Heading>
      <div
        key={`${question.id}-${shakeKey}`}
        className={cn("grid gap-2", shakeKey && "shake")}
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {question.options?.map((option, index) => (
          <button
            key={index}
            type="button"
            onClick={() => onAnswer(index)}
            className={cn(
              tile,
              "grid size-16 place-items-center border-neutral-700 bg-secondary font-mono text-3xl text-white hover:border-yellow-300 sm:size-20",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NumberHuntBoard({ question, onAnswer, shakeKey }: BoardProps) {
  const size = question.grid?.size ?? 5;
  const cells = question.grid?.cells ?? [];
  const [found, setFound] = useState(question.progress ?? 0);

  useEffect(() => setFound(question.progress ?? 0), [question.id, question.progress]);

  return (
    <div className="relative z-10 flex flex-col items-center gap-5">
      <Heading>
        Find <span className="text-blue-400">{Math.min(found + 1, cells.length)}</span>
      </Heading>
      <div
        key={`${question.id}-${shakeKey}`}
        className={cn("grid gap-1.5", shakeKey && "shake")}
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {cells.map((value) => {
          const done = value <= found;
          return (
            <button
              key={value}
              type="button"
              disabled={done}
              onClick={() => {
                if (value === found + 1) setFound(value);
                onAnswer(value);
              }}
              className={cn(
                tile,
                "grid size-14 place-items-center text-2xl sm:size-16",
                done
                  ? "cursor-default border-blue-300/40 bg-blue-400/20 text-blue-300/50"
                  : "border-neutral-700 bg-secondary text-white hover:border-blue-300",
              )}
            >
              {value}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function QuickBalanceBoard({ question, onAnswer, shakeKey }: BoardProps) {
  const [left, rest] = (question.prompt ?? "").split(" ? ");
  return (
    <div className="relative z-10 flex w-full flex-col items-center gap-8">
      <Heading>Balance the equation</Heading>
      <p key={`q-${question.id}`} className="pop-in flex items-center gap-4 font-display text-6xl text-white sm:text-7xl">
        <span>{left}</span>
        <span className="grid size-16 place-items-center rounded-xl border border-b-4 border-blue-300 bg-blue-400 text-secondary">?</span>
        <span>{rest}</span>
      </p>
      <div key={`s-${shakeKey}`} className={cn("grid w-full grid-cols-4 gap-3", shakeKey && "shake")}>
        {question.options?.map((option, index) => (
          <button
            key={index}
            type="button"
            onClick={() => onAnswer(index)}
            className={cn(tile, "h-20 border-neutral-600 bg-secondary text-5xl text-white hover:border-blue-300 hover:bg-blue-400 hover:text-secondary")}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export const ROUND_BOARDS: Partial<Record<PublicQuestion["kind"], (props: BoardProps) => React.ReactNode>> = {
  higher_lower: HigherLowerBoard,
  missing_number: MissingNumberBoard,
  number_recall: NumberRecallBoard,
  echo_grid: EchoGridBoard,
  color_clash: ColorClashBoard,
  odd_one_out: OddOneOutBoard,
  number_hunt: NumberHuntBoard,
  quick_balance: QuickBalanceBoard,
};
