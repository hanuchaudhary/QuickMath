import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { gameTitle } from "@quickmath/common";
import { IconX } from "@tabler/icons-react";
import { MathPrompt } from "@/components/math-prompt";
import { FlashAnzanBoard, MindSnapBoard } from "@/components/memory-play";
import { ROUND_BOARDS } from "@/components/games/round-boards";
import { gameTypeCard } from "@/components/game-types";
import { UserAvatar } from "@/components/user-avatar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Input } from "@/components/ui/input";
import { ThreeDButton } from "@/components/ui/3d-button";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { evaluatePrompt } from "@/lib/math-prompt";
import { arenaPath, readGameQuery } from "@/lib/game-params";
import { cn } from "@/lib/utils";
import { SoundToggle } from "@/components/ui/sound";

export function PlaygroundPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { type, mode } = readGameQuery(location.search);
  const user = useAuthStore((s) => s.user);
  const room = useGameStore((s) => s.room);
  const connected = useGameStore((s) => s.connected);
  const hydrated = useGameStore((s) => s.hydrated);
  const pendingResume = useGameStore((s) => s.pendingResume);
  const forfeit = useGameStore((s) => s.forfeit);
  const question = useGameStore((s) => s.question);
  const stats = useGameStore((s) => s.stats);
  const lastShakeAt = useGameStore((s) => s.lastShakeAt);
  const answer = useGameStore((s) => s.answer);
  const [value, setValue] = useState("");
  const [now, setNow] = useState(Date.now());
  const [tapOut, setTapOut] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setValue("");
  }, [question?.id, question?.phase]);

  const remaining = useMemo(() => {
    if (!room?.endedAt) return room?.gameConfig.timeLimit ?? 0;
    return Math.max(0, Math.ceil((room.endedAt - now) / 1000));
  }, [now, room]);

  const me = room?.players.find((p) => p.id === user?.id) ?? room?.players[0];
  const opponents = room?.players.filter((p) => p.id !== me?.id) ?? [];
  const myScore = stats.find((s) => s.userId === me?.id)?.score ?? 0;

  if (pendingResume) {
    return (
      <div className="grid min-h-dvh place-items-center font-display text-2xl text-white/40">
        Duel paused
      </div>
    );
  }

  if (!hydrated || !connected) {
    return (
      <div className="grid min-h-dvh place-items-center font-display text-2xl text-white/40">
        Reconnecting...
      </div>
    );
  }

  if (!room || room.id !== roomId) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <ThreeDButton type="button" className="w-fit px-6 py-2 text-3xl" onClick={() => navigate(arenaPath(type, mode))}>
          Return to arena
        </ThreeDButton>
      </div>
    );
  }

  const card = gameTypeCard(room.gameType);
  const total = room.gameConfig.timeLimit;
  const percent = total > 0 ? (remaining / total) * 100 : 0;
  const shakeKey = lastShakeAt;
  const RoundBoard = question ? ROUND_BOARDS[question.kind] : undefined;

  function submitMath(raw: string) {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || raw.trim() === "") return;
    const expected = question?.answer ?? (question?.prompt ? evaluatePrompt(question.prompt) : null);
    if (expected === null || expected === undefined || parsed !== expected) return;
    answer(parsed);
    setValue("");
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center px-4 pt-6 sm:px-6">
      <div className="flex w-full max-w-3xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("subheading", card.text)}>{card.label}</p>
          <h1 className="truncate font-display text-3xl leading-none sm:text-4xl">
            {gameTitle(room.gameType, room.gameMode)}
          </h1>
        </div>
        <div className="flex items-center gap-2">
        <SoundToggle className="size-9 rounded-lg text-white/50 hover:bg-white/5 hover:text-white" />
        <ThreeDButton
          type="button"
          onClick={() => setTapOut(true)}
          className="flex w-fit items-center gap-2 px-3 py-1.5 text-lg"
        >
          <IconX size={16} />
          <span className="hidden sm:inline">Tap out</span>
        </ThreeDButton>
        </div>
      </div>

      <div className="mt-5 w-full max-w-3xl rounded-2xl border border-b-4 border-neutral-700 bg-secondary p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          {me ? <PlayerHud name={me.username} avatar={me.avatar} score={myScore} isMe accent={card.text} /> : <span />}
          <div className={cn("rounded-lg border border-b-4 border-neutral-700 bg-background px-3 py-1 font-display text-3xl tabular-nums tracking-[0.12em]", remaining <= 10 && "text-red-400")}>
            {String(Math.floor(remaining / 60))}:{String(remaining % 60).padStart(2, "0")}
          </div>
          <div className="flex items-center justify-end gap-3">
            {opponents.slice(0, 3).map((opponent) => (
              <PlayerHud
                key={opponent.id}
                name={opponent.username}
                avatar={opponent.avatar}
                score={stats.find((s) => s.userId === opponent.id)?.score ?? 0}
                compact={opponents.length > 1}
                reverse
              />
            ))}
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-background">
          <div className={cn("h-full rounded-full transition-[width] duration-300 ease-linear", card.bg)} style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="relative mt-10 grid min-h-[360px] w-full max-w-xl place-items-center">
        <div className="play-grid pointer-events-none absolute inset-0" />
        {!question ? (
          <p className="font-display text-3xl text-white/40">Get ready...</p>
        ) : question.kind === "mind_snap" ? (
          <MindSnapBoard question={question} onSubmit={(cells) => answer(cells)} shake={Boolean(lastShakeAt)} />
        ) : question.kind === "flash_anzan" ? (
          <FlashAnzanBoard
            question={question}
            value={value}
            onChange={setValue}
            onSubmit={(n) => {
              answer(n);
              setValue("");
            }}
          />
        ) : RoundBoard ? (
          <RoundBoard question={question} onAnswer={answer} shakeKey={shakeKey} />
        ) : (
          <MathPrompt prompt={question.prompt ?? ""} />
        )}
      </div>

      {question?.kind === "math" ? (
        <div className="mb-16 mt-auto w-full max-w-md text-center">
          <Input
            autoFocus
            value={value}
            placeholder="TYPE YOUR ANSWER"
            onChange={(e) => {
              const next = e.target.value.replace(/[^\d-]/g, "");
              setValue(next);
              submitMath(next);
            }}
            className={cn(
              "h-14 w-full rounded-lg border border-b-4 border-neutral-700 bg-background px-4 text-center font-display text-2xl font-bold tracking-[0.15em] text-white outline-none placeholder:text-center placeholder:text-muted-foreground focus:border-emerald-400",
              lastShakeAt ? "shake" : "",
            )}
            key={lastShakeAt}
          />
        </div>
      ) : (
        <div className="mb-16 mt-auto" />
      )}

      <ConfirmDialog
        open={tapOut}
        eyebrow="BAIL"
        title="TAP OUT?"
        body="Walk away now and your rival takes the win."
        confirmLabel="Tap out"
        cancelLabel="Stay in"
        onClose={() => setTapOut(false)}
        onConfirm={() => {
          setTapOut(false);
          forfeit();
        }}
      />
    </div>
  );
}

function PlayerHud({
  name,
  avatar,
  score,
  isMe,
  accent,
  compact,
  reverse,
}: {
  name: string;
  avatar?: string;
  score: number;
  isMe?: boolean;
  accent?: string;
  compact?: boolean;
  reverse?: boolean;
}) {
  const previous = useRef(score);
  const [gain, setGain] = useState<{ amount: number; key: number } | null>(null);

  useEffect(() => {
    const amount = score - previous.current;
    previous.current = score;
    if (amount > 0) setGain({ amount, key: Date.now() });
  }, [score]);

  return (
    <div className={cn("relative flex min-w-0 items-center gap-2 sm:gap-3", reverse && "flex-row-reverse text-right")}>
      <UserAvatar className={cn("ring-4", isMe ? "ring-red-400" : "ring-neutral-700")} name={name} src={avatar || undefined} />
      {!compact && (
        <div className="min-w-0">
          <p className="max-w-[110px] truncate text-sm font-semibold">
            {name}
            {isMe && <span className="text-muted-foreground"> (you)</span>}
          </p>
          <p className={cn("font-display text-2xl leading-none tabular-nums", accent)}>{score}</p>
        </div>
      )}
      {compact && (
        <span className="absolute -top-2 -right-2 grid min-w-6 place-items-center rounded-full border bg-background px-1 font-display text-sm">
          {score}
        </span>
      )}
      {gain && (
        <span key={gain.key} className={cn("score-pop pointer-events-none absolute -top-6 font-display text-2xl text-lime", reverse ? "right-0" : "left-10")}>
          +{gain.amount}
        </span>
      )}
    </div>
  );
}
