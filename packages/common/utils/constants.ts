export const GameType = {
  MATHS: "MATHS",
  PUZZLE: "PUZZLE",
  MEMORY: "MEMORY",
  LOGIC: "LOGIC",
} as const;

export type GameType = (typeof GameType)[keyof typeof GameType];

export const GameMode = {
  DEFAULT: "DEFAULT",
  DUEL: "DUELS",
  FASTEST_FINGER_FIRST: "FASTEST_FINGER_FIRST",

  HIGHER_LOWER: "HIGHER_LOWER",
  MISSING_NUMBER: "MISSING_NUMBER",

  // MEMORY
  MIND_SNAP_DUEL: "MIND_SNAP_DUEL",
  FLASH_ANZAN_DUEL: "FLASH_ANZAN_DUEL",
  NUMBER_RECALL: "NUMBER_RECALL",
  ECHO_GRID: "ECHO_GRID",

  COLOR_CLASH: "COLOR_CLASH",
  ODD_ONE_OUT: "ODD_ONE_OUT",

  NUMBER_HUNT: "NUMBER_HUNT",
  QUICK_BALANCE: "QUICK_BALANCE",
} as const;

export type GameMode = (typeof GameMode)[keyof typeof GameMode];

export type GameDifficulty = "easy" | "medium" | "hard";

export type GameConfig = {
  maxPlayersCount: number;
  questionsCount: number;
  difficulty: GameDifficulty;
  timeLimit: number;
};

export const GAME_MODES_BY_TYPE: Record<GameType, GameMode[]> = {
  [GameType.MATHS]: [
    GameMode.DUEL,
    GameMode.FASTEST_FINGER_FIRST,
    GameMode.HIGHER_LOWER,
    GameMode.MISSING_NUMBER,
  ],
  [GameType.PUZZLE]: [GameMode.NUMBER_HUNT, GameMode.QUICK_BALANCE],
  [GameType.MEMORY]: [
    GameMode.MIND_SNAP_DUEL,
    GameMode.FLASH_ANZAN_DUEL,
    GameMode.NUMBER_RECALL,
    GameMode.ECHO_GRID,
  ],
  [GameType.LOGIC]: [GameMode.COLOR_CLASH, GameMode.ODD_ONE_OUT],
};

export const SHARED_CONFIG: GameConfig = {
  maxPlayersCount: 2,
  questionsCount: 100,
  difficulty: "medium",
  timeLimit: 60,
};

export const DEFAULT_GAME_CONFIG_BY_MODE: Record<GameMode, GameConfig> = {
  [GameMode.DEFAULT]: SHARED_CONFIG,
  [GameMode.DUEL]: SHARED_CONFIG,
  [GameMode.FASTEST_FINGER_FIRST]: {
    ...SHARED_CONFIG,
    timeLimit: 120,
  },
  [GameMode.MIND_SNAP_DUEL]: {
    ...SHARED_CONFIG,
    timeLimit: 120,
  },
  [GameMode.FLASH_ANZAN_DUEL]: {
    ...SHARED_CONFIG,
    timeLimit: 120,
  },
  [GameMode.HIGHER_LOWER]: SHARED_CONFIG,
  [GameMode.MISSING_NUMBER]: { ...SHARED_CONFIG, timeLimit: 90 },
  [GameMode.NUMBER_RECALL]: { ...SHARED_CONFIG, timeLimit: 90 },
  [GameMode.ECHO_GRID]: { ...SHARED_CONFIG, timeLimit: 90 },
  [GameMode.COLOR_CLASH]: SHARED_CONFIG,
  [GameMode.ODD_ONE_OUT]: SHARED_CONFIG,
  [GameMode.NUMBER_HUNT]: { ...SHARED_CONFIG, timeLimit: 90 },
  [GameMode.QUICK_BALANCE]: SHARED_CONFIG,
};

export function isGameType(value: unknown): value is GameType {
  return (
    typeof value === "string" &&
    Object.values(GameType).includes(value as GameType)
  );
}

export function isGameMode(value: unknown): value is GameMode {
  return (
    typeof value === "string" &&
    Object.values(GameMode).includes(value as GameMode)
  );
}

export function resolveGameMode(
  gameType: GameType,
  gameMode?: unknown,
): GameMode {
  const allowed = GAME_MODES_BY_TYPE[gameType];
  if (isGameMode(gameMode) && allowed.includes(gameMode)) {
    return gameMode;
  }
  return allowed[0] ?? GameMode.DEFAULT;
}

export function gameTypeOfMode(mode: GameMode): GameType {
  for (const [type, modes] of Object.entries(GAME_MODES_BY_TYPE)) {
    if (modes.includes(mode)) return type as GameType;
  }
  return GameType.MATHS;
}

export function getGameConfig(
  gameType: GameType,
  gameMode?: unknown,
): GameConfig {
  const mode = resolveGameMode(gameType, gameMode);
  return DEFAULT_GAME_CONFIG_BY_MODE[mode];
}

export const GAME_MODE_COPY: Record<
  GameMode,
  { lines: [string, string]; blurb: string }
> = {
  [GameMode.DEFAULT]: {
    lines: ["DEFAULT", "MODE"],
    blurb: "No extra modes yet. This queue uses the default game mode.",
  },
  [GameMode.DUEL]: {
    lines: ["SPRINT", "DUELS"],
    blurb: "Race to solve the most in 1 minute",
  },
  [GameMode.FASTEST_FINGER_FIRST]: {
    lines: ["FASTEST FINGERS", "DUELS"],
    blurb: "Be the first to answer each question",
  },
  [GameMode.MIND_SNAP_DUEL]: {
    lines: ["MIND SNAP", "DUEL"],
    blurb: "Hold the pattern, then match it before your rival does.",
  },
  [GameMode.FLASH_ANZAN_DUEL]: {
    lines: ["FLASH ANZAN", "DUEL"],
    blurb: "Numbers flash by. Add them up faster than your opponent.",
  },
  [GameMode.HIGHER_LOWER]: {
    lines: ["HIGHER", "OR LOWER"],
    blurb: "Two sums, one tap. Pick the bigger one before your rival does.",
  },
  [GameMode.MISSING_NUMBER]: {
    lines: ["MISSING", "NUMBER"],
    blurb: "Crack the pattern and fill the gap in the sequence.",
  },
  [GameMode.NUMBER_RECALL]: {
    lines: ["NUMBER", "RECALL"],
    blurb: "Digits flash, then vanish. Type them back. It only gets longer.",
  },
  [GameMode.ECHO_GRID]: {
    lines: ["ECHO", "GRID"],
    blurb: "Tiles light up in order. Tap them back in the same order.",
  },
  [GameMode.COLOR_CLASH]: {
    lines: ["COLOR", "CLASH"],
    blurb: "Tap the ink color, not the word. Your brain will fight you.",
  },
  [GameMode.ODD_ONE_OUT]: {
    lines: ["ODD ONE", "OUT"],
    blurb: "One tile is not like the others. Spot it first.",
  },
  [GameMode.NUMBER_HUNT]: {
    lines: ["NUMBER", "HUNT"],
    blurb: "A scrambled board. Tap every number in order, as fast as you can.",
  },
  [GameMode.QUICK_BALANCE]: {
    lines: ["QUICK", "BALANCE"],
    blurb: "Pick the operator that makes the equation true.",
  },
};

export function gameTitle(gameType: GameType, gameMode: GameMode): string {
  if (
    gameType === GameType.MATHS &&
    gameMode === GameMode.FASTEST_FINGER_FIRST
  ) {
    return "Fastest Fingers";
  }
  if (gameType === GameType.MATHS && gameMode === GameMode.DUEL) {
    return "Sprint Duels";
  }
  if (gameMode === GameMode.MIND_SNAP_DUEL) return "Mind Snap Duel";
  if (gameMode === GameMode.FLASH_ANZAN_DUEL) return "Flash Anzan Duel";
  if (gameMode === GameMode.HIGHER_LOWER) return "Higher or Lower";
  if (gameMode === GameMode.MISSING_NUMBER) return "Missing Number";
  if (gameMode === GameMode.NUMBER_RECALL) return "Number Recall";
  if (gameMode === GameMode.ECHO_GRID) return "Echo Grid";
  if (gameMode === GameMode.COLOR_CLASH) return "Color Clash";
  if (gameMode === GameMode.ODD_ONE_OUT) return "Odd One Out";
  if (gameMode === GameMode.NUMBER_HUNT) return "Number Hunt";
  if (gameMode === GameMode.QUICK_BALANCE) return "Quick Balance";
  if (gameType === GameType.MEMORY) return "Memory";
  if (gameType === GameType.PUZZLE) return "Puzzle";
  if (gameType === GameType.LOGIC) return "Logic";
  return "Duel";
}
