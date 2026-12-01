import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Swords, Trophy, UserPlus, Zap } from "lucide-react";
import { IconBrandGithubFilled } from "@tabler/icons-react";
import {
  GAME_MODES_BY_TYPE,
  gameTitle,
  gameTypeOfMode,
  type GameMode,
  type GameType,
} from "@quickmath/common";
import { useAuthStore } from "@/stores/auth.store";
import { GAME_TYPES } from "@/components/game-types";
import { GameShowcaseCard } from "@/components/game-showcase";
import { ColorClashDemo } from "@/components/demos/game-demos";
import { UserAvatar } from "@/components/user-avatar";
import { ThreeDButton } from "@/components/ui/3d-button";
import { http, type LeaderboardEntry } from "@/lib/http";
import { playPath } from "@/lib/game-params";
import { cn } from "@/lib/utils";
import { SoundToggle } from "@/components/ui/sound";

const ALL_MODES = Object.values(GAME_MODES_BY_TYPE).flat();

const STEPS = [
  {
    icon: Zap,
    title: "Pick a game",
    body: "Twelve quick-fire games across maths, memory, logic and puzzles.",
  },
  {
    icon: Swords,
    title: "Get matched",
    body: "Jump in the queue, open a private room, or challenge someone online.",
  },
  {
    icon: Trophy,
    title: "Race to the top",
    body: "Every round is live. Out-think your rival and climb the board.",
  },
];

const PLAY_STYLES = [
  {
    title: "Quick match",
    body: "Hit play and we pair you with the next rival in the queue.",
    tone: "bg-red-400 border-red-300",
  },
  {
    title: "Private room",
    body: "Set the timer, difficulty and seats. Share a six-letter code.",
    tone: "bg-green-400 border-green-300",
  },
  {
    title: "Challenge",
    body: "See who is online and send a duel straight to them.",
    tone: "bg-yellow-400 border-yellow-300",
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    http
      .getLeaderboard()
      .then((res) => setLeaders(res.leaderboard.slice(0, 5)))
      .catch(() => setLeaders([]));
  }, []);

  function play(mode?: GameMode) {
    if (!user) {
      navigate("/auth");
      return;
    }
    if (!mode) {
      navigate("/arena");
      return;
    }
    navigate(playPath(gameTypeOfMode(mode), mode));
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-20 border-b border-white/5 bg-background/80 px-4 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-full bg-red-400 text-black">
              <Swords className="size-4" />
            </span>
            <span className="font-display text-3xl font-bold tracking-tighter text-red-400">
              Quick<span className="text-white">Math</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold uppercase text-muted-foreground md:flex">
            <a href="#games" className="hover:text-white">
              Games
            </a>
            <a href="#how" className="hover:text-white">
              How it works
            </a>
            <a href="#leaderboard" className="hover:text-white">
              Leaderboard
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <SoundToggle className="size-9 rounded-lg text-white/50 hover:bg-white/5 hover:text-white" />
            <ThreeDButton
              type="button"
              onClick={() => play()}
              className="w-fit px-5 py-1"
            >
              {user ? "Enter arena" : "Play now"}
            </ThreeDButton>
          </div>
        </div>
      </header>

      <section className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-4 pt-24 pb-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="hero-rise text-sm font-semibold uppercase text-red-400">
            {ALL_MODES.length} games · live 1v1 · no calculators
          </p>
          <h1
            className="hero-rise mt-3 font-display text-7xl font-bold leading-[0.85] tracking-tighter text-white sm:text-8xl lg:text-9xl"
            style={{ animationDelay: "80ms" }}
          >
            RACE YOUR
            <br />
            <span className="text-red-400">BRAIN</span>
          </h1>
          <p
            className="hero-rise mt-6 max-w-md text-sm font-medium uppercase text-muted-foreground sm:text-base"
            style={{ animationDelay: "160ms" }}
          >
            Quick-fire maths, memory, logic and puzzle duels against real
            people. First to the answer takes the point.
          </p>
          <div
            className="hero-rise mt-8 flex flex-wrap gap-3"
            style={{ animationDelay: "240ms" }}
          >
            <ThreeDButton className="w-fit px-10 py-2" onClick={() => play()}>
              Start a duel
            </ThreeDButton>
            <ThreeDButton
              type="button"
              variant="tertiary"
              className="w-fit border-neutral-500 bg-neutral-600 px-10 py-2 text-white hover:bg-neutral-500"
              onClick={() =>
                document
                  .getElementById("games")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              See all games
            </ThreeDButton>
          </div>
          <dl
            className="hero-rise mt-10 grid max-w-md grid-cols-3 gap-3"
            style={{ animationDelay: "320ms" }}
          >
            {[
              { value: ALL_MODES.length, label: "Games" },
              { value: GAME_TYPES.length, label: "Categories" },
              { value: "1v1", label: "Live duels" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-b-4 border-neutral-700 bg-secondary px-4 py-3"
              >
                <dt className="subheading">{stat.label}</dt>
                <dd className="font-display text-4xl leading-none">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="hero-rise relative" style={{ animationDelay: "200ms" }}>
          <div className="absolute -top-4 -left-3 z-10 -rotate-6 rounded-lg border border-b-4 border-yellow-300 bg-yellow-400 px-3 py-1 font-display text-xl text-secondary">
            Live round
          </div>
          <div className="preview-bg rounded-t-[32px]">
            <ColorClashDemo fill />
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-y border-white/8 bg-panel py-3">
        <div className="marquee-track flex w-max gap-10 whitespace-nowrap">
          {[...ALL_MODES, ...ALL_MODES].map((mode, index) => (
            <span
              key={`${mode}-${index}`}
              className="font-display text-2xl text-white/35"
            >
              {gameTitle(gameTypeOfMode(mode), mode).toUpperCase()}
              <span className="ml-10 text-red-400">●</span>
            </span>
          ))}
        </div>
      </div>

      <section id="how" className="mx-auto max-w-6xl px-4 py-24">
        <p className="subheading">How it works</p>
        <h2 className="mt-2 font-display text-6xl leading-none">
          Three steps to a win
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="relative rounded-3xl border border-b-4 border-neutral-700 bg-secondary p-6"
            >
              <span className="absolute -top-4 right-5 grid size-10 place-items-center rounded-full border border-b-4 border-red-300 bg-red-400 font-display text-2xl text-secondary">
                {index + 1}
              </span>
              <step.icon className="size-8 text-red-400" />
              <h3 className="mt-6 font-display text-4xl leading-none">
                {step.title}
              </h3>
              <p className="mt-3 text-sm text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="games" className="mx-auto max-w-6xl px-4 pb-24">
        <p className="subheading">The games</p>
        <h2 className="mt-2 font-display text-6xl leading-none">
          Pick your poison
        </h2>
        <div className="mt-12 space-y-16">
          {GAME_TYPES.map((type) => (
            <GameCategory key={type.id} type={type.id} onPlay={play} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24">
        <p className="subheading">Ways to play</p>
        <h2 className="mt-2 font-display text-6xl leading-none">
          Queue, room or call-out
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PLAY_STYLES.map((style) => (
            <div
              key={style.title}
              className={cn(
                "rounded-3xl border border-b-8 p-6 text-secondary",
                style.tone,
              )}
            >
              <h3 className="font-display text-5xl leading-none">
                {style.title}
              </h3>
              <p className="mt-4 text-sm font-semibold">{style.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="leaderboard"
        className="mx-auto grid max-w-6xl gap-8 px-4 pb-24 lg:grid-cols-[1fr_1.2fr]"
      >
        <div>
          <p className="subheading">Leaderboard</p>
          <h2 className="mt-2 font-display text-6xl leading-none">
            Who's on top
          </h2>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            Every finished duel counts. Wins across all twelve games decide the
            board.
          </p>
          <ThreeDButton className="mt-6 w-fit px-8 py-2" onClick={() => play()}>
            Claim a spot
          </ThreeDButton>
        </div>
        <ol className="space-y-2">
          {leaders.length === 0 ? (
            <li className="rounded-2xl border border-b-4 border-neutral-700 bg-secondary px-5 py-6 text-center font-display text-2xl text-muted-foreground">
              The board is empty. Be the first.
            </li>
          ) : (
            leaders.map((entry) => (
              <li
                key={entry.user.id}
                className="flex items-center gap-4 rounded-2xl border border-b-4 border-neutral-700 bg-secondary px-4 py-3"
              >
                <span
                  className={cn(
                    "w-8 font-display text-3xl",
                    entry.rank === 1
                      ? "text-yellow-400"
                      : "text-muted-foreground",
                  )}
                >
                  #{entry.rank}
                </span>
                <UserAvatar
                  name={entry.user.username}
                  src={entry.user.avatar || undefined}
                />
                <span className="flex-1 truncate font-semibold">
                  {entry.user.username}
                </span>
                <span className="text-right">
                  <span className="block font-display text-2xl leading-none text-red-400">
                    {entry.wins}
                  </span>
                  <span className="subheading">wins</span>
                </span>
              </li>
            ))
          )}
        </ol>
      </section>

      <section className="px-4 pb-24">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-[32px] border border-b-8 border-red-300 bg-red-400 p-8 text-secondary sm:p-12 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-6xl leading-none sm:text-7xl">
              Ready, set, think.
            </h2>
            <p className="mt-3 max-w-md text-sm font-semibold uppercase">
              Free to play. Sign up with an email and you are in a duel in
              seconds.
            </p>
          </div>
          <ThreeDButton
            variant="secondary"
            className="flex w-fit items-center gap-2 px-8 py-2 text-2xl"
            onClick={() => (user ? play() : navigate("/auth"))}
          >
            <UserPlus className="size-5" />
            {user ? "Enter arena" : "Create account"}
          </ThreeDButton>
        </div>
      </section>

      <footer className="border-t border-white/5 px-4 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-4xl font-bold tracking-tighter text-red-400">
              Quick<span className="text-white">Math</span>
            </p>
            <p className="mt-2 max-w-sm text-sm font-medium uppercase text-muted-foreground">
              Mental sport arena
            </p>
          </div>
          <ThreeDButton
            onClick={() =>
              window.open("https://github.com/hanuchaudhary", "_blank")
            }
            className="w-fit rounded-md border-neutral-300 bg-neutral-400 p-2 text-background hover:bg-neutral-300"
          >
            <IconBrandGithubFilled className="size-6" />
          </ThreeDButton>
        </div>
        <p className="mx-auto mt-8 max-w-6xl text-xs text-white/25">
          © {new Date().getFullYear()} QuickMath
        </p>
      </footer>
    </div>
  );
}

function GameCategory({
  type,
  onPlay,
}: {
  type: GameType;
  onPlay: (mode: GameMode) => void;
}) {
  const card = GAME_TYPES.find((c) => c.id === type)!;
  const modes = GAME_MODES_BY_TYPE[type];
  return (
    <div>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid size-10 place-items-center rounded-xl text-secondary",
            card.bg,
          )}
        >
          {card.icon}
        </span>
        <h3 className={cn("font-display text-5xl leading-none", card.text)}>
          {card.label}
        </h3>
        <span className="subheading mt-2">{modes.length} games</span>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {modes.map((mode) => (
          <GameShowcaseCard
            key={mode}
            mode={mode}
            onPlay={() => onPlay(mode)}
          />
        ))}
      </div>
    </div>
  );
}
