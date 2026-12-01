import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Crown } from "lucide-react";
import { gameTitle } from "@quickmath/common";
import { UserAvatar } from "@/components/user-avatar";
import { ThreeDButton } from "@/components/ui/3d-button";
import { gameTypeCard } from "@/components/game-types";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { arenaPath, playPath, readGameQuery } from "@/lib/game-params";
import { cn } from "@/lib/utils";

export function ResultsPage() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = readGameQuery(location.search);
  const user = useAuthStore((s) => s.user);
  const room = useGameStore((s) => s.room);
  const stats = useGameStore((s) => s.stats);
  const winnerId = useGameStore((s) => s.winnerId);
  const resetMatch = useGameStore((s) => s.resetMatch);
  const connected = useGameStore((s) => s.connected);
  const hydrated = useGameStore((s) => s.hydrated);

  if (!hydrated || !connected) {
    return <div className="grid min-h-dvh place-items-center font-display text-2xl text-white/40">Reconnecting...</div>;
  }

  const type = room?.gameType ?? query.type;
  const mode = room?.gameMode ?? query.mode;
  const card = gameTypeCard(type);
  const won = winnerId === user?.id;
  const tied = winnerId === null;
  const ranked = (room?.players ?? [])
    .map((player) => {
      const stat = stats.find((s) => s.userId === player.id);
      return { player, score: stat?.score ?? 0, answered: stat?.answeredCount ?? 0 };
    })
    .sort((a, b) => Number(b.player.id === winnerId) - Number(a.player.id === winnerId) || b.score - a.score);

  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-xl">
        <div className={cn("pop-in rounded-[32px] border border-b-8 p-8 text-center text-secondary", tied ? "border-neutral-300 bg-neutral-400" : won ? "border-green-300 bg-green-400" : "border-red-300 bg-red-400")}>
          <p className="font-display text-xl">{gameTitle(type, mode)} · Match over</p>
          <h1 className="mt-2 font-display text-8xl leading-none tracking-tighter">{tied ? "Draw" : won ? "You win" : "Defeat"}</h1>
          <p className="mt-2 text-sm font-semibold uppercase">Room {roomId?.slice(0, 8)}</p>
        </div>

        <ol className="mt-6 space-y-2">
          {ranked.map(({ player, score, answered }, index) => {
            const isWinner = winnerId ? player.id === winnerId : false;
            return (
              <li
                key={player.id}
                style={{ animationDelay: `${120 + index * 80}ms` }}
                className={cn(
                  "card-in flex items-center gap-4 rounded-2xl border border-b-4 bg-secondary px-4 py-3",
                  player.id === user?.id ? card.border : "border-neutral-700",
                )}
              >
                <span className="w-8 font-display text-3xl text-muted-foreground">{index + 1}</span>
                <span className="relative">
                  <UserAvatar name={player.username} src={player.avatar || undefined} />
                  {isWinner ? <Crown className="absolute -top-3 -right-2 size-5 rotate-12 fill-yellow-400 text-yellow-400" /> : null}
                </span>
                <span className="flex-1 truncate font-semibold">
                  {player.username}
                  {player.id === user?.id ? <span className="text-muted-foreground"> (you)</span> : null}
                </span>
                <span className="text-right">
                  <span className={cn("block font-display text-3xl leading-none tabular-nums", card.text)}>{score}</span>
                  <span className="subheading">{answered} solved</span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {room?.isPrivate ? (
            <ThreeDButton
              type="button"
              className={cn("py-2 text-secondary", card.button)}
              onClick={() => {
                resetMatch();
                navigate("/compete");
              }}
            >
              Back to rooms
            </ThreeDButton>
          ) : (
            <ThreeDButton
              type="button"
              className={cn("py-2 text-secondary", card.button)}
              onClick={() => {
                resetMatch();
                navigate(playPath(type, mode));
              }}
            >
              Play again
            </ThreeDButton>
          )}
          <ThreeDButton
            type="button"
            variant="tertiary"
            className="border-neutral-500 bg-neutral-600 py-2 text-white hover:bg-neutral-500"
            onClick={() => {
              resetMatch();
              navigate(arenaPath(type, mode));
            }}
          >
            Back to arena
          </ThreeDButton>
        </div>
      </div>
    </div>
  );
}
