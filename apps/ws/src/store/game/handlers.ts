import { GameMode, GameType } from "@quickmath/common";
import type { GameModeHandler } from "../../utils/types";
import { FastestFingerFirst } from "./maths/fastest-finger-first";
import { SprintDuel } from "./maths/duel";
import { MindSnapDuel } from "./memory/mind-snap";
import { FlashAnzanDuel } from "./memory/flash-anzan";
import { RoundDuel } from "./round-duel";
import {
  colorClash,
  echoGrid,
  higherLower,
  missingNumber,
  numberHunt,
  numberRecall,
  oddOneOut,
  quickBalance,
} from "../../utils/rounds";

const handlers: Partial<
  Record<GameType, Partial<Record<GameMode, GameModeHandler>>>
> = {
  [GameType.MATHS]: {
    [GameMode.DUEL]: new SprintDuel(),
    [GameMode.FASTEST_FINGER_FIRST]: new FastestFingerFirst(),
    [GameMode.HIGHER_LOWER]: new RoundDuel("higher_lower", higherLower),
    [GameMode.MISSING_NUMBER]: new RoundDuel("missing_number", missingNumber),
  },
  [GameType.MEMORY]: {
    [GameMode.MIND_SNAP_DUEL]: new MindSnapDuel(),
    [GameMode.FLASH_ANZAN_DUEL]: new FlashAnzanDuel(),
    [GameMode.NUMBER_RECALL]: new RoundDuel("number_recall", numberRecall),
    [GameMode.ECHO_GRID]: new RoundDuel("echo_grid", echoGrid),
  },
  [GameType.LOGIC]: {
    [GameMode.COLOR_CLASH]: new RoundDuel("color_clash", colorClash),
    [GameMode.ODD_ONE_OUT]: new RoundDuel("odd_one_out", oddOneOut),
  },
  [GameType.PUZZLE]: {
    [GameMode.NUMBER_HUNT]: new RoundDuel("number_hunt", numberHunt),
    [GameMode.QUICK_BALANCE]: new RoundDuel("quick_balance", quickBalance),
  },
};

export function getHandler(
  gameType: GameType,
  gameMode: GameMode,
): GameModeHandler | undefined {
  return handlers[gameType]?.[gameMode];
}
