import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GameMode, gameTitle, GameType, gameTypeOfMode, isGameMode, type CreateCustomRoomSchema } from "@quickmath/common";
import { useAuthStore } from "@/stores/auth.store";
import { UserAvatar } from "@/components/user-avatar";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { http, type GameSummary, type ModeStats, type StatsSummary } from "@/lib/http";
import { ThreeDButton } from "@/components/ui/3d-button";
import { useGameStore } from "@/stores/game.store";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { gameTypeCard } from "@/components/game-types";
import { TopPlayersPanel, winRate } from "@/components/player-panel";
import { cn } from "@/lib/utils";
import RoomForm from "./room-form";
import { toast } from "sonner";

const EMPTY_STATS: StatsSummary = { gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalScore: 0, rank: 0 };

const RESULT_STYLE = {
  WIN: "bg-green-400 border-green-300",
  LOSS: "bg-red-400 border-red-300",
  DRAW: "bg-neutral-300 border-neutral-200",
} as const;

export function ProfilePage() {
  const { username: routeName } = useParams();
  const { user: me, logout } = useAuthStore();

  const [profile, setProfile] = useState<{
    id: string;
    username: string;
    avatar?: string;
    email?: string;
    createdAt?: string;
  } | null>(null);
  const [missing, setMissing] = useState(false);
  const [stats, setStats] = useState<StatsSummary>(EMPTY_STATS);
  const [modes, setModes] = useState<ModeStats[]>([]);
  const [games, setGames] = useState<GameSummary[]>([]);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const isOwner = Boolean(me && profile && me.id === profile.id);

  useEffect(() => {
    if (!routeName) return;
    setMissing(false);
    void http
      .getProfile(routeName)
      .then((res) => {
        setProfile(res.user);
        setStats(res.stats);
        setModes(res.modes);
        setGames(res.games);
      })
      .catch(() => {
        setProfile(null);
        setMissing(true);
      });
  }, [routeName]);

  return (
    <div className="grid min-h-dvh gap-6 px-4 py-6 md:px-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 md:px-8">
        {missing ? (
          <div className="mt-10 rounded-3xl border border-b-4 border-neutral-700 bg-secondary p-8">
            <p className="text-sm font-medium text-red-400">PROFILE</p>
            <h1 className="mt-4 font-display text-5xl font-bold tracking-tighter">
              PLAYER
              <br />
              NOT FOUND
            </h1>
            <p className="mt-4 text-sm text-muted-foreground">No one in QuickMath uses that handle.</p>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-6 rounded-3xl border border-b-4 border-neutral-700 bg-secondary p-6">
              <div className="flex items-center gap-5">
                <UserAvatar name={profile?.username ?? routeName ?? "Player"} src={profile?.avatar || undefined} size="lg" />
                <div>
                  <p className="subheading text-red-400">{stats.rank > 0 ? `Rank #${stats.rank}` : "Player"}</p>
                  <h1 className="font-display text-5xl leading-none tracking-tighter sm:text-6xl">{profile?.username ?? routeName}</h1>
                  <p className="subheading">
                    {isOwner && profile?.email ? profile.email : `@${profile?.username ?? routeName}`}
                    {profile?.createdAt ? ` · joined ${new Date(profile.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : ""}
                  </p>
                </div>
              </div>
              {isOwner ? (
                <ThreeDButton
                  type="button"
                  variant="tertiary"
                  className="w-fit border-neutral-500 bg-neutral-600 px-10 py-2 text-white hover:bg-neutral-500"
                  onClick={() => setConfirmLogout(true)}
                >
                  Log out
                </ThreeDButton>
              ) : profile ? (
                <ChallengeFormDialog challengedId={profile.id} challengedUsername={profile.username} />
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Played" value={stats.gamesPlayed} />
              <Stat label="Wins" value={stats.wins} tone="text-green-400" />
              <Stat label="Win rate" value={`${winRate(stats)}%`} />
              <Stat label="Total score" value={stats.totalScore} tone="text-red-400" />
            </div>

            <h2 className="mt-10 mb-3 font-display text-4xl">By game</h2>
            {modes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No games finished yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {modes.map((row) => (
                  <ModeTile key={row.mode} row={row} />
                ))}
              </div>
            )}

            <h2 className="mt-10 mb-3 font-display text-4xl">Match history</h2>
            <div className="space-y-2">
              {games.map((game) => (
                <MatchRow key={game.id} game={game} />
              ))}
              {games.length === 0 ? <p className="text-sm text-muted-foreground">No matches yet.</p> : null}
            </div>
          </>
        )}
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-6 xl:self-start">
        <TopPlayersPanel limit={8} />
      </aside>

      <ConfirmDialog
        open={confirmLogout}
        title="LOG OUT?"
        body="You'll need to sign in again to keep playing."
        confirmLabel="Log out"
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          void logout();
        }}
      />
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="rounded-3xl border border-b-4 border-neutral-700 bg-secondary p-5">
      <p className="subheading">{label}</p>
      <p className={cn("mt-2 font-display text-5xl leading-none tracking-tight", tone)}>{value}</p>
    </div>
  );
}

function ModeTile({ row }: { row: ModeStats }) {
  const card = gameTypeCard(row.type);
  return (
    <div className="overflow-hidden rounded-2xl border border-b-4 border-neutral-700 bg-secondary">
      <div className={cn("h-1.5", card.bg)} />
      <div className="p-4">
        <p className={cn("subheading", card.text)}>{card.label}</p>
        <p className="font-display text-2xl leading-tight">{gameTitle(row.type, row.mode)}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <MiniStat label="Played" value={row.played} />
          <MiniStat label="W / L" value={`${row.wins}/${row.losses}`} />
          <MiniStat label="Best" value={row.bestScore} />
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-background px-2 py-1.5">
      <p className="font-display text-xl leading-none">{value}</p>
      <p className="subheading whitespace-nowrap text-[10px]">{label}</p>
    </div>
  );
}

function MatchRow({ game }: { game: GameSummary }) {
  const mode = isGameMode(game.mode) ? game.mode : null;
  const type = mode ? gameTypeOfMode(mode) : GameType.MATHS;
  const card = gameTypeCard(type);
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-b-4 border-neutral-700 bg-secondary px-4 py-3">
      <span className={cn("w-16 rounded-lg border border-b-4 py-0.5 text-center font-display text-lg text-secondary", RESULT_STYLE[game.result])}>
        {game.result}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-2xl leading-tight">{mode ? gameTitle(type, mode) : game.mode}</p>
        <p className="subheading truncate">
          <span className={card.text}>{card.label}</span> · vs {game.opponents.map((o) => o.username).join(", ") || "-"} ·{" "}
          {new Date(game.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
        </p>
      </div>
      <div className="text-right">
        <p className="font-display text-3xl leading-none tabular-nums text-red-400">{game.score}</p>
        <p className="subheading">{game.opponents.map((o) => o.score).join(" / ") || "-"}</p>
      </div>
    </div>
  );
}

const ChallengeFormDialog = ({ challengedId, challengedUsername }: { challengedId: string, challengedUsername: string }) => {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<CreateCustomRoomSchema>({
    gameType: GameType.MATHS,
    gameMode: GameMode.DUEL,
    gameConfig: {
      difficulty: "medium",
      timeLimit: 2,
      maxPlayers: 2,
    },
  });

  const { connected, challengeUser } = useGameStore();
  const navigate = useNavigate();

  const handleGameTypeChange = (value: string) => {
    setConfig((prev) => ({
      ...prev,
      gameType: value as GameType,
    }));
  }

  const handleChallenge = () => {
    if (!challengedId) return;
    if (connected) {
      challengeUser(challengedId, config.gameType, config.gameMode);
      toast.success(`Challenge sent to ${challengedUsername}`);
      setOpen(false);
    } else {
      navigate("/arena");
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>
        <span
          className="px-6 py-2 rounded-lg bg-neutral-200 border-neutral-400 hover:bg-white hover:border-neutral-400 border border-b-4 font-display text-xl font-semibold text-secondary transition-all cursor-pointer active:border-b-0 active:translate-y-0.5 active:scale-95"
        >
          Challenge
        </span>
      </DialogTrigger>
      <DialogContent className={"border border-b-6 md:min-w-2xl"} showCloseButton={false}>
        <div>
          <h2 className="font-display text-3xl font-bold">
            Challenge <span className="text-red-400">{challengedUsername}</span>
          </h2>
          <p className="subheading text-xs! font-semibold!">
            Choose the game mode and difficulty you want to play.
          </p>
        </div>
        <RoomForm handleGameTypeChange={handleGameTypeChange} config={config} setConfig={setConfig} />
        <ThreeDButton
          type="button"
          variant="secondary"
          className="w-full py-2 "
          onClick={handleChallenge}
        >
          Challenge
        </ThreeDButton>
      </DialogContent>
    </Dialog>
  )
}