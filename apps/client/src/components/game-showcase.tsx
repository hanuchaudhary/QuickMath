import {
  DEFAULT_GAME_CONFIG_BY_MODE,
  GAME_MODE_COPY,
  gameTitle,
  gameTypeOfMode,
  type GameMode,
} from "@quickmath/common";
import { GAME_DEMOS } from "@/components/demos/game-demos";
import { gameTypeCard } from "@/components/game-types";
import { ThreeDButton } from "@/components/ui/3d-button";
import { cn } from "@/lib/utils";

export function GameShowcaseCard({
  mode,
  onPlay,
  actionLabel = "Play",
  selected,
  className,
}: {
  mode: GameMode;
  onPlay?: () => void;
  actionLabel?: string;
  selected?: boolean;
  className?: string;
}) {
  const type = gameTypeOfMode(mode);
  const card = gameTypeCard(type);
  const Demo = GAME_DEMOS[mode];
  const copy = GAME_MODE_COPY[mode];

  return (
    <article className={cn("card-in group flex flex-col", className)}>
      <div
        className={cn(
          "preview-bg rounded-t-3xl transition-transform duration-300 group-hover:-translate-y-1",
          selected && "-translate-y-1",
        )}
      >
        {Demo ? <Demo fill /> : null}
      </div>
      <div className="flex flex-1 flex-col pt-1 px-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-4xl leading-none tracking-tight">
            {gameTitle(type, mode)}
          </h3>
          <span className="subheading">
            {Math.round(
              (DEFAULT_GAME_CONFIG_BY_MODE[mode].timeLimit / 60) * 10,
            ) / 10}{" "}
            min · 1v1
          </span>
        </div>
        <p className="subheading max-w-xs">{copy.blurb}</p>
        {onPlay ? (
          <ThreeDButton
            type="button"
            onClick={onPlay}
            className={cn("mt-10 py-1.5 text-secondary", card.button)}
          >
            {actionLabel}
          </ThreeDButton>
        ) : null}
      </div>
    </article>
  );
}
