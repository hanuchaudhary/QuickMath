import type { ComponentType } from "react";
import { GameMode } from "@quickmath/common";
import { Field } from "@/stageshow/kit/controls";
import type { Act } from "@/stageshow/kit/act";
import { DemoStage, type Score } from "./demo-frame";

const RED = "#f87171";
const GREEN = "#4ade80";
const BLUE = "#60a5fa";
const YELLOW = "#facc15";

type DemoProps = { fill?: boolean; className?: string };

const tile = (name: string, on = false, done = false) => ({
  "data-target": name,
  "data-cursor": "pointer",
  "data-on": on,
  "data-done": done,
  className: "qm-tile",
});

type HL = Score & { round: number; picked: number | null };
const HL_ROUNDS = [
  { options: ["47 + 38", "9 × 8"], answer: 0 },
  { options: ["6 × 14", "96 − 9"], answer: 1 },
];

export function HigherLowerDemo({ fill }: DemoProps) {
  const initial: HL = { me: 3, rival: 3, round: 0, picked: null };
  async function script(a: Act<HL>) {
    await a.wait(1000);
    await a.click("hl-0");
    await a.set({ picked: 0, me: 4 });
    await a.wait(900);
    await a.set({ round: 1, picked: null, rival: 4 });
    await a.wait(800);
    await a.click("hl-1");
    await a.set({ picked: 1, me: 5 });
    await a.wait(2200);
  }
  return (
    <DemoStage accent={RED} initial={initial} poster={{ ...initial, picked: 0, me: 4 }} script={script} timer="0:42" fill={fill}>
      {(s) => {
        const round = HL_ROUNDS[s.round]!;
        return (
          <div className="grid w-full gap-4">
            <p className="qm-label">Which is bigger?</p>
            <div className="grid grid-cols-2 gap-3">
              {round.options.map((label, i) => (
                <div key={`${s.round}-${i}`} {...tile(`hl-${i}`, s.picked === i)} style={{ height: 104, fontSize: 34 }}>
                  {label}
                </div>
              ))}
            </div>
          </div>
        );
      }}
    </DemoStage>
  );
}

type Typed = Score & { typed: string; solved: boolean };

export function MissingNumberDemo({ fill }: DemoProps) {
  const initial: Typed = { me: 6, rival: 5, typed: "", solved: false };
  const terms = ["3", "6", "?", "24", "48"];
  async function script(a: Act<Typed>) {
    await a.wait(1200);
    await a.type("typed", "12", { interval: 160 });
    await a.wait(250);
    await a.set({ solved: true, me: 7 });
    await a.wait(2600);
  }
  return (
    <DemoStage accent={RED} initial={initial} poster={{ ...initial, typed: "12", solved: true, me: 7 }} script={script} timer="1:05" fill={fill}>
      {(s) => (
        <div className="grid w-full justify-items-center gap-5">
          <p className="qm-label">Fill the gap</p>
          <div className="flex gap-2">
            {terms.map((term, i) => (
              <span key={i} {...tile(`mn-${i}`, term === "?")} style={{ width: 52, height: 52, fontSize: 26 }}>
                {term === "?" ? (s.solved ? "12" : "?") : term}
              </span>
            ))}
          </div>
          <Field className="qm-field w-48" value={s.typed} placeholder="Answer" focused={!s.solved} status={s.solved ? "valid" : undefined} />
        </div>
      )}
    </DemoStage>
  );
}

type Recall = Score & { phase: "show" | "recall"; typed: string; solved: boolean };

export function NumberRecallDemo({ fill }: DemoProps) {
  const initial: Recall = { me: 2, rival: 2, phase: "show", typed: "", solved: false };
  async function script(a: Act<Recall>) {
    await a.wait(2200);
    await a.set({ phase: "recall" });
    await a.wait(500);
    await a.type("typed", "48271", { interval: 170 });
    await a.wait(250);
    await a.set({ solved: true, me: 3 });
    await a.wait(2400);
  }
  return (
    <DemoStage accent={GREEN} initial={initial} poster={{ ...initial, phase: "recall", typed: "48271", solved: true, me: 3 }} script={script} timer="0:58" fill={fill}>
      {(s) => (
        <div className="relative grid w-full place-items-center" style={{ height: 150 }}>
          <div className="qm-fade absolute grid justify-items-center gap-3" data-show={s.phase === "show"}>
            <p className="qm-label">Lock it in</p>
            <p className="qm-big" style={{ fontSize: 64, letterSpacing: "0.25em", color: GREEN }}>48271</p>
          </div>
          <div className="qm-fade absolute grid justify-items-center gap-3" data-show={s.phase === "recall"}>
            <p className="qm-label">Type the 5 digits</p>
            <Field className="qm-field w-52" value={s.typed} placeholder="What did you see?" focused={!s.solved} status={s.solved ? "valid" : undefined} />
          </div>
        </div>
      )}
    </DemoStage>
  );
}

type Echo = Score & { lit: number | null; phase: "watch" | "repeat"; count: number };
const ECHO = [4, 0, 8, 2];

export function EchoGridDemo({ fill }: DemoProps) {
  const initial: Echo = { me: 4, rival: 3, lit: null, phase: "watch", count: 0 };
  async function script(a: Act<Echo>) {
    await a.wait(600);
    for (const cell of ECHO) {
      await a.set({ lit: cell });
      await a.wait(380);
      await a.set({ lit: null });
      await a.wait(140);
    }
    await a.set({ phase: "repeat" });
    for (const [i, cell] of ECHO.entries()) {
      await a.click(`echo-${cell}`);
      a.put({ lit: cell, count: i + 1 });
      await a.wait(160);
      a.put({ lit: null });
    }
    await a.set({ me: 5 });
    await a.wait(2200);
  }
  return (
    <DemoStage accent={GREEN} initial={initial} poster={{ ...initial, phase: "repeat", count: 4, me: 5 }} script={script} timer="1:12" fill={fill}>
      {(s) => (
        <div className="grid justify-items-center gap-3">
          <p className="qm-label">{s.phase === "watch" ? "Watch the order" : `Repeat it · ${s.count}/4`}</p>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} {...tile(`echo-${i}`, s.lit === i)} style={{ width: 44, height: 44 }} />
            ))}
          </div>
        </div>
      )}
    </DemoStage>
  );
}

type Clash = Score & { round: number; picked: number | null };
const CLASH = [
  { word: "BLUE", ink: YELLOW, answer: 3 },
  { word: "RED", ink: GREEN, answer: 1 },
];
const CLASH_OPTIONS = [
  { label: "RED", color: RED },
  { label: "GREEN", color: GREEN },
  { label: "BLUE", color: BLUE },
  { label: "YELLOW", color: YELLOW },
];

export function ColorClashDemo({ fill, className }: DemoProps) {
  const initial: Clash = { me: 7, rival: 6, round: 0, picked: null };
  async function script(a: Act<Clash>) {
    await a.wait(1100);
    await a.click("cc-3");
    await a.set({ picked: 3, me: 8 });
    await a.wait(800);
    await a.set({ round: 1, picked: null, rival: 7 });
    await a.wait(900);
    await a.click("cc-1");
    await a.set({ picked: 1, me: 9 });
    await a.wait(2200);
  }
  return (
    <DemoStage accent={YELLOW} initial={initial} poster={{ ...initial, picked: 3, me: 8 }} script={script} timer="0:37" fill={fill} className={className}>
      {(s) => {
        const round = CLASH[s.round]!;
        return (
          <div className="grid w-full justify-items-center gap-4">
            <p key={s.round} className="qm-big pop-in" style={{ fontSize: 60, color: round.ink }}>{round.word}</p>
            <div className="grid w-full grid-cols-2 gap-2">
              {CLASH_OPTIONS.map((option, i) => (
                <span key={option.label} {...tile(`cc-${i}`, s.picked === i)} style={{ height: 40, fontSize: 20, display: "flex", gap: 8, justifyContent: "flex-start", paddingLeft: 12, ...(s.picked === i ? { background: option.color, borderColor: option.color } : {}) }}>
                  <span style={{ width: 14, height: 14, borderRadius: 99, background: option.color }} />
                  {option.label}
                </span>
              ))}
            </div>
          </div>
        );
      }}
    </DemoStage>
  );
}

type Odd = Score & { found: boolean };

export function OddOneOutDemo({ fill }: DemoProps) {
  const initial: Odd = { me: 5, rival: 4, found: false };
  const odd = 10;
  async function script(a: Act<Odd>) {
    await a.wait(1200);
    await a.move("odd-5", { duration: 500 });
    await a.wait(200);
    await a.click(`odd-${odd}`);
    await a.set({ found: true, me: 6 });
    await a.wait(2600);
  }
  return (
    <DemoStage accent={YELLOW} initial={initial} poster={{ ...initial, found: true, me: 6 }} script={script} timer="0:49" fill={fill}>
      {(s) => (
        <div className="grid justify-items-center gap-3">
          <p className="qm-label">Spot the odd one</p>
          <div className="grid grid-cols-4 gap-1.5">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} {...tile(`odd-${i}`, s.found && i === odd)} style={{ width: 34, height: 34, fontSize: 19, fontFamily: "IBM Plex Mono, monospace" }}>
                {i === odd ? "Q" : "O"}
              </span>
            ))}
          </div>
        </div>
      )}
    </DemoStage>
  );
}

type Hunt = Score & { found: number };
const HUNT = [7, 2, 12, 5, 14, 1, 9, 16, 3, 11, 6, 13, 10, 4, 15, 8];

export function NumberHuntDemo({ fill }: DemoProps) {
  const initial: Hunt = { me: 1, rival: 1, found: 0 };
  async function script(a: Act<Hunt>) {
    await a.wait(900);
    for (let n = 1; n <= 5; n++) {
      await a.click(`hunt-${n}`);
      await a.set({ found: n });
      await a.wait(120);
    }
    await a.wait(2400);
  }
  return (
    <DemoStage accent={BLUE} initial={initial} poster={{ ...initial, found: 5 }} script={script} timer="1:21" fill={fill}>
      {(s) => (
        <div className="grid justify-items-center gap-3">
          <p className="qm-label">
            Find <span style={{ color: BLUE }}>{s.found + 1}</span>
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {HUNT.map((n) => (
              <span key={n} {...tile(`hunt-${n}`, false, n <= s.found)} style={{ width: 34, height: 34, fontSize: 19 }}>
                {n}
              </span>
            ))}
          </div>
        </div>
      )}
    </DemoStage>
  );
}

type Balance = Score & { picked: boolean };
const OPS = ["+", "−", "×", "÷"];

export function QuickBalanceDemo({ fill }: DemoProps) {
  const initial: Balance = { me: 4, rival: 4, picked: false };
  async function script(a: Act<Balance>) {
    await a.wait(1300);
    await a.click("op-2");
    await a.set({ picked: true, me: 5 });
    await a.wait(2600);
  }
  return (
    <DemoStage accent={BLUE} initial={initial} poster={{ ...initial, picked: true, me: 5 }} script={script} timer="0:33" fill={fill}>
      {(s) => (
        <div className="grid w-full justify-items-center gap-5">
          <p className="qm-label">Balance the equation</p>
          <p className="qm-big flex items-center gap-3" style={{ fontSize: 46 }}>
            7 <span {...tile("slot", true)} style={{ width: 46, height: 46, fontSize: 32 }}>{s.picked ? "×" : "?"}</span> 6 = 42
          </p>
          <div className="grid w-full grid-cols-4 gap-2">
            {OPS.map((op, i) => (
              <span key={op} {...tile(`op-${i}`, s.picked && i === 2)} style={{ height: 46, fontSize: 30 }}>
                {op}
              </span>
            ))}
          </div>
        </div>
      )}
    </DemoStage>
  );
}

type Sprint = Score & { round: number; typed: string };
const SPRINT = [
  { prompt: "48 + 27", answer: "75" },
  { prompt: "13 × 6", answer: "78" },
];

function SprintBoard({ s }: { s: Sprint }) {
  const round = SPRINT[s.round]!;
  return (
    <div className="grid w-full justify-items-center gap-5">
      <p key={s.round} className="qm-big pop-in" style={{ fontSize: 64 }}>{round.prompt}</p>
      <Field className="qm-field w-52" value={s.typed} placeholder="Type your answer" focused />
    </div>
  );
}

export function SprintDemo({ fill }: DemoProps) {
  const initial: Sprint = { me: 9, rival: 8, round: 0, typed: "" };
  async function script(a: Act<Sprint>) {
    await a.wait(900);
    await a.type("typed", "75", { interval: 170 });
    await a.wait(200);
    await a.set({ round: 1, typed: "", me: 10, rival: 9 });
    await a.wait(800);
    await a.type("typed", "78", { interval: 170 });
    await a.wait(200);
    await a.set({ me: 11 });
    await a.wait(2000);
  }
  return (
    <DemoStage accent={RED} initial={initial} poster={{ ...initial, typed: "75" }} script={script} timer="0:41" fill={fill}>
      {(s) => <SprintBoard s={s} />}
    </DemoStage>
  );
}

export function FastestFingerDemo({ fill }: DemoProps) {
  const initial: Sprint = { me: 3, rival: 4, round: 0, typed: "" };
  async function script(a: Act<Sprint>) {
    await a.wait(900);
    await a.type("typed", "7", { interval: 170 });
    await a.wait(150);
    await a.set({ round: 1, typed: "", rival: 5 });
    await a.wait(700);
    await a.type("typed", "78", { interval: 140 });
    await a.wait(150);
    await a.set({ me: 4 });
    await a.wait(2200);
  }
  return (
    <DemoStage accent={RED} initial={initial} poster={{ ...initial, round: 1, typed: "78", me: 4 }} script={script} timer="1:30" fill={fill}>
      {(s) => <SprintBoard s={s} />}
    </DemoStage>
  );
}

type Snap = Score & { phase: "show" | "recall"; picked: number[] };
const SNAP = [1, 6, 11, 12];

export function MindSnapDemo({ fill }: DemoProps) {
  const initial: Snap = { me: 2, rival: 2, phase: "show", picked: [] };
  async function script(a: Act<Snap>) {
    await a.wait(2000);
    await a.set({ phase: "recall" });
    await a.wait(400);
    for (const cell of SNAP) {
      await a.click(`snap-${cell}`);
      a.put((s) => ({ picked: [...s.picked, cell] }));
    }
    await a.set({ me: 3 });
    await a.wait(2200);
  }
  return (
    <DemoStage accent={GREEN} initial={initial} poster={{ ...initial, phase: "recall", picked: SNAP, me: 3 }} script={script} timer="1:44" fill={fill}>
      {(s) => (
        <div className="grid justify-items-center gap-3">
          <p className="qm-label">{s.phase === "show" ? "Hold the pattern" : "Light 4 cells"}</p>
          <div className="grid grid-cols-4 gap-1.5">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} {...tile(`snap-${i}`, s.phase === "show" ? SNAP.includes(i) : s.picked.includes(i))} style={{ width: 34, height: 34 }} />
            ))}
          </div>
        </div>
      )}
    </DemoStage>
  );
}

type Anzan = Score & { shown: number | null; phase: "flash" | "answer"; typed: string; solved: boolean };
const ANZAN = [4, 9, 2, 7];

export function FlashAnzanDemo({ fill }: DemoProps) {
  const initial: Anzan = { me: 3, rival: 2, shown: null, phase: "flash", typed: "", solved: false };
  async function script(a: Act<Anzan>) {
    await a.wait(500);
    for (const n of ANZAN) {
      await a.set({ shown: n });
      await a.wait(520);
    }
    await a.set({ shown: null, phase: "answer" });
    await a.wait(400);
    await a.type("typed", "22", { interval: 170 });
    await a.wait(200);
    await a.set({ solved: true, me: 4 });
    await a.wait(2200);
  }
  return (
    <DemoStage accent={GREEN} initial={initial} poster={{ ...initial, phase: "answer", typed: "22", solved: true, me: 4 }} script={script} timer="1:18" fill={fill}>
      {(s) => (
        <div className="relative grid w-full place-items-center" style={{ height: 150 }}>
          <div className="qm-fade absolute grid justify-items-center gap-2" data-show={s.phase === "flash"}>
            <p className="qm-label">Add them up</p>
            <p key={s.shown ?? "none"} className="qm-big pop-in" style={{ fontSize: 84, minHeight: 84 }}>{s.shown ?? ""}</p>
          </div>
          <div className="qm-fade absolute grid justify-items-center gap-3" data-show={s.phase === "answer"}>
            <p className="qm-label">Sum</p>
            <Field className="qm-field w-44" value={s.typed} placeholder="Total" focused={!s.solved} status={s.solved ? "valid" : undefined} />
          </div>
        </div>
      )}
    </DemoStage>
  );
}

export const GAME_DEMOS: Partial<Record<GameMode, ComponentType<DemoProps>>> = {
  [GameMode.DUEL]: SprintDemo,
  [GameMode.FASTEST_FINGER_FIRST]: FastestFingerDemo,
  [GameMode.HIGHER_LOWER]: HigherLowerDemo,
  [GameMode.MISSING_NUMBER]: MissingNumberDemo,
  [GameMode.MIND_SNAP_DUEL]: MindSnapDemo,
  [GameMode.FLASH_ANZAN_DUEL]: FlashAnzanDemo,
  [GameMode.NUMBER_RECALL]: NumberRecallDemo,
  [GameMode.ECHO_GRID]: EchoGridDemo,
  [GameMode.COLOR_CLASH]: ColorClashDemo,
  [GameMode.ODD_ONE_OUT]: OddOneOutDemo,
  [GameMode.NUMBER_HUNT]: NumberHuntDemo,
  [GameMode.QUICK_BALANCE]: QuickBalanceDemo,
};
