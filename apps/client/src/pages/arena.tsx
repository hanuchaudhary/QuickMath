import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  GAME_MODES_BY_TYPE,
  GameType,
  resolveGameMode,
  type GameMode,
} from "@quickmath/common";
import {
  GAME_PARAM,
  modeParam,
  parseGameParam,
  parseModeParam,
  playPath,
} from "@/lib/game-params";
import { OnlineUsers } from "@/components/online-users";
import { GAME_TYPES, gameTypeCard } from "@/components/game-types";
import { GameTypePicker } from "@/components/game-type-picker";
import { GameShowcaseCard } from "@/components/game-showcase";
import {
  MyStatsPanel,
  OnlineDuelPanel,
  TopPlayersPanel,
} from "@/components/player-panel";
import { cn } from "@/lib/utils";

export function ArenaPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedType = parseGameParam(searchParams.get("game"));
  const selectedMode = parseModeParam(selectedType, searchParams.get("mode"));
  const card = gameTypeCard(selectedType);
  const modes = GAME_MODES_BY_TYPE[selectedType];
  const focusMode = selectedMode ?? resolveGameMode(selectedType);

  function setArenaParams(type: GameType, mode?: GameMode) {
    const next: Record<string, string> = { game: GAME_PARAM[type] };
    if (mode) next.mode = modeParam(mode);
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    if (searchParams.get("game")) return;
    setArenaParams(GameType.MATHS);
  }, [searchParams]);

  function play(mode: GameMode) {
    setArenaParams(selectedType, mode);
    navigate(playPath(selectedType, mode));
  }

  return (
    <div className="grid min-h-dvh gap-6 px-4 py-6 md:px-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 md:px-8">
        <OnlineUsers />
        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className={cn("subheading", card.text)}>Arena</p>
            <h1 className="font-display text-6xl leading-none">
              Choose your game
            </h1>
          </div>
          <p className="subheading hidden sm:block">
            {Object.values(GAME_MODES_BY_TYPE).flat().length} games
          </p>
        </div>
        <div className="mt-6">
          <GameTypePicker
            types={GAME_TYPES}
            selectedId={selectedType}
            onSelect={(id) => setArenaParams(id)}
          />
        </div>
        <div key={selectedType} className="mt-6 grid gap-4 sm:grid-cols-2">
          {modes.map((mode) => (
            <GameShowcaseCard
              key={mode}
              mode={mode}
              selected={selectedMode === mode}
              actionLabel="Find a match"
              onPlay={() => play(mode)}
            />
          ))}
        </div>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-6 xl:self-start">
        <MyStatsPanel />
        <OnlineDuelPanel mode={focusMode} />
        <TopPlayersPanel />
      </aside>
    </div>
  );
}
