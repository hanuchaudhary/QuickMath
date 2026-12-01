import type { GameAnswer, GameDifficulty, PublicQuestion } from "@quickmath/common";
import { generateOne, randInt } from "./math";

export type RoundCheck = "correct" | "wrong" | "progress";

export type RoundSpec = {
  question: Partial<PublicQuestion>;
  reveal?: Partial<PublicQuestion>;
  revealMs?: number;
  check: (answer: GameAnswer, progress: number) => RoundCheck;
};

export type RoundGenerator = (index: number, difficulty: GameDifficulty) => RoundSpec;

const level = (difficulty: GameDifficulty) =>
  difficulty === "easy" ? 0 : difficulty === "medium" ? 1 : 2;

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

const pick = (expected: number) => (answer: GameAnswer): RoundCheck =>
  answer === expected ? "correct" : "wrong";

const sameList = (expected: number[]) => (answer: GameAnswer): RoundCheck =>
  Array.isArray(answer) &&
  answer.length === expected.length &&
  answer.every((value, i) => value === expected[i])
    ? "correct"
    : "wrong";

export const higherLower: RoundGenerator = (index, difficulty) => {
  const left = generateOne(index, difficulty);
  let right = generateOne(index, difficulty);
  while (right.answer === left.answer) {
    right = generateOne(index, difficulty);
  }
  return {
    question: {
      prompt: "Which is bigger?",
      options: [{ label: left.question }, { label: right.question }],
    },
    check: pick(left.answer > right.answer ? 0 : 1),
  };
};

export const missingNumber: RoundGenerator = (_index, difficulty) => {
  const kind = randInt(0, level(difficulty) + 1);
  const start = randInt(1, 9 + level(difficulty) * 10);
  const terms: number[] = [start];
  const step = randInt(2, 6 + level(difficulty) * 4);
  const ratio = randInt(2, 3);
  for (let i = 1; i < 5; i++) {
    const prev = terms[i - 1]!;
    if (kind === 0) terms.push(prev + step);
    else if (kind === 1) terms.push(i % 2 ? prev + step : prev - Math.ceil(step / 2));
    else if (kind === 2) terms.push(prev * ratio);
    else terms.push(prev + step * i);
  }
  const gap = randInt(1, terms.length - 1);
  return {
    question: {
      prompt: terms.map((term, i) => (i === gap ? "?" : String(term))).join(", "),
    },
    check: pick(terms[gap]!),
  };
};

export const numberRecall: RoundGenerator = (index, difficulty) => {
  const length = 3 + level(difficulty) + Math.floor(index / 2);
  const digits = Array.from({ length }, (_, i) => randInt(i === 0 ? 1 : 0, 9));
  return {
    question: { target: length },
    reveal: { sequence: digits },
    revealMs: 900 + length * 400,
    check: sameList(digits),
  };
};

export const echoGrid: RoundGenerator = (index, difficulty) => {
  const size = difficulty === "hard" ? 4 : 3;
  const length = 3 + level(difficulty) + Math.floor(index / 2);
  const sequence: number[] = [];
  while (sequence.length < length) {
    const cell = randInt(0, size * size - 1);
    if (cell !== sequence[sequence.length - 1]) sequence.push(cell);
  }
  return {
    question: { grid: { size }, target: length },
    reveal: { sequence },
    revealMs: 500 + length * 650,
    check: sameList(sequence),
  };
};

const COLORS = [
  { label: "RED", color: "#f87171" },
  { label: "GREEN", color: "#4ade80" },
  { label: "BLUE", color: "#60a5fa" },
  { label: "YELLOW", color: "#facc15" },
  { label: "PURPLE", color: "#c084fc" },
  { label: "ORANGE", color: "#fb923c" },
];

export const colorClash: RoundGenerator = (_index, difficulty) => {
  const palette = shuffle(COLORS.slice(0, difficulty === "hard" ? 6 : 4)).slice(0, 4);
  const ink = palette[randInt(0, palette.length - 1)]!;
  const word = palette.filter((c) => c !== ink)[randInt(0, palette.length - 2)]!;
  return {
    question: {
      prompt: word.label,
      color: ink.color,
      options: palette.map((c) => ({ label: c.label, color: c.color })),
    },
    check: pick(palette.indexOf(ink)),
  };
};

const LOOKALIKES = [
  ["O", "Q"],
  ["E", "F"],
  ["b", "d"],
  ["M", "N"],
  ["6", "9"],
  ["S", "5"],
  ["Z", "2"],
  ["8", "B"],
  ["C", "G"],
  ["V", "U"],
] as const;

export const oddOneOut: RoundGenerator = (_index, difficulty) => {
  const size = difficulty === "easy" ? 3 : difficulty === "medium" ? 4 : 5;
  const [base, odd] = shuffle([...LOOKALIKES[randInt(0, LOOKALIKES.length - 1)]!]);
  const oddIndex = randInt(0, size * size - 1);
  return {
    question: {
      grid: { size },
      options: Array.from({ length: size * size }, (_, i) => ({
        label: i === oddIndex ? odd! : base!,
      })),
    },
    check: pick(oddIndex),
  };
};

export const numberHunt: RoundGenerator = (_index, difficulty) => {
  const size = difficulty === "easy" ? 4 : 5;
  const total = size * size;
  return {
    question: {
      grid: { size, cells: shuffle(Array.from({ length: total }, (_, i) => i + 1)) },
      target: total,
    },
    check: (answer, progress) => {
      if (answer !== progress + 1) return "wrong";
      return answer === total ? "correct" : "progress";
    },
  };
};

const OPERATORS = ["+", "−", "×", "÷"] as const;

function apply(op: number, a: number, b: number) {
  if (op === 0) return a + b;
  if (op === 1) return a - b;
  if (op === 2) return a * b;
  return b !== 0 && a % b === 0 ? a / b : Number.NaN;
}

export const quickBalance: RoundGenerator = (_index, difficulty) => {
  const max = 9 + level(difficulty) * 15;
  while (true) {
    const op = randInt(0, 3);
    let a = randInt(2, max);
    const b = randInt(2, op >= 2 ? 9 + level(difficulty) * 3 : max);
    if (op === 3) a = b * randInt(2, 9 + level(difficulty) * 3);
    if (op === 1 && a < b) continue;
    const result = apply(op, a, b);
    const matches = OPERATORS.filter((_, i) => apply(i, a, b) === result);
    if (matches.length !== 1) continue;
    return {
      question: {
        prompt: `${a} ? ${b} = ${result}`,
        options: OPERATORS.map((label) => ({ label })),
      },
      check: pick(op),
    };
  }
};
