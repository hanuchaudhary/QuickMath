import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { gameTitle, gameTypeOfMode, type GameMode } from "@quickmath/common";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { http, type LeaderboardEntry, type StatsSummary } from "@/lib/http";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";

export function winRate(stats: Pick<StatsSummary, "wins" | "gamesPlayed">) {
  return stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;
}

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border border-b-4 border-neutral-700 bg-secondary p-4", className)}>
      <p className="subheading mb-3">{title}</p>
      {children}
    </section>
  );
}

export function MyStatsPanel() {
  const [stats, setStats] = useState<StatsSummary | null>(null);

  useEffect(() => {
    http
      .myStats()
      .then((res) => setStats(res.stats))
      .catch(() => setStats(null));
  }, []);

  const tiles = [
    { label: "Played", value: stats?.gamesPlayed ?? 0 },
    { label: "Wins", value: stats?.wins ?? 0 },
    { label: "Win rate", value: `${stats ? winRate(stats) : 0}%` },
    { label: "Rank", value: stats ? `#${stats.rank}` : "-" },
  ];

  return (
    <Panel title="Your stats">
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl bg-background px-3 py-2">
            <p className="subheading">{tile.label}</p>
            <p className="font-display text-3xl leading-none">{tile.value}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function TopPlayersPanel({ mode, limit = 5 }: { mode?: GameMode; limit?: number }) {
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    http
      .getLeaderboard({ mode })
      .then((res) => setRows(res.leaderboard.slice(0, limit)))
      .catch(() => setRows([]));
  }, [mode, limit]);

  return (
    <Panel title={mode ? `Top in ${gameTitle(gameTypeOfMode(mode), mode)}` : "Top players"}>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No finished games yet.</p>
      ) : (
        <ol className="space-y-1">
          {rows.map((row) => (
            <li key={row.user.id}>
              <Link to={`/profile/${row.user.username}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-background">
                <span className={cn("w-6 font-display text-xl", row.rank === 1 ? "text-yellow-400" : "text-muted-foreground")}>
                  {row.rank}
                </span>
                <UserAvatar name={row.user.username} src={row.user.avatar || undefined} size="sm" />
                <span className="flex-1 truncate text-sm font-semibold">{row.user.username}</span>
                <span className="font-display text-xl text-red-400">{row.wins}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

export function OnlineDuelPanel({ mode, limit = 6 }: { mode: GameMode; limit?: number }) {
  const user = useAuthStore((s) => s.user);
  const onlineUsers = useGameStore((s) => s.onlineUsers);
  const challengeUser = useGameStore((s) => s.challengeUser);
  const others = onlineUsers.filter((u) => u.id !== user?.id);
  const type = gameTypeOfMode(mode);

  return (
    <Panel title={`Online now · ${others.length}`}>
      {others.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nobody else is online. Queue up and someone will join.</p>
      ) : (
        <ul className="space-y-1">
          {others.slice(0, limit).map((person) => (
            <li key={person.id} className="flex items-center gap-3 rounded-xl px-2 py-1.5">
              <UserAvatar isOnline name={person.username} src={person.avatar || undefined} size="sm" />
              <Link to={`/profile/${person.username}`} className="flex-1 truncate text-sm font-semibold hover:underline">
                {person.username}
              </Link>
              <button
                type="button"
                onClick={() => {
                  challengeUser(person.id, type, mode);
                  toast.success(`Challenged ${person.username} to ${gameTitle(type, mode)}`);
                }}
                className="rounded-lg border border-b-4 border-red-300 bg-red-400 px-3 py-0.5 font-display text-base text-secondary transition active:translate-y-0.5 active:border-b-2"
              >
                Duel
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
