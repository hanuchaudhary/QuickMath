import {
  createCustomRoomSchema,
  GAME_MODES_BY_TYPE,
  getGameConfig,
  isGameType,
  joinCustomRoomSchema,
  resolveGameMode,
  toPlayerStats,
  winnerIdFromStats,
  WsEvent,
  type CreateCustomRoomSchema,
  type GameAnswer,
  type GameMode,
  type GameType,
  type JoinCustomRoomSchema,
  type RawStat,
  type RoomChallenge,
  type RoomPayload,
} from "@quickmath/common";
import type {
  GameRoom,
  PhaseContext,
  PlayerState,
  RoomStatus,
  User,
} from "../utils/types";
import { prisma } from "@quickmath/db";
import { CHALLENGE_TTL_MS, type RoomManager } from "./room.manager";
import type { UserManager } from "./user.manager";
import type { WsManager } from "./ws.manager";
import { getHandler } from "./game/handlers";
import { generateJoinCode } from "../utils/lib";

const START_DELAY_MS = 3000;
const FINISH_GC_MS = 1000 * 60;
const ONLINE_BROADCAST_MS = 250;

function publicUser(user: Pick<User, "id" | "username" | "avatar">) {
  return { id: user.id, username: user.username, avatar: user.avatar };
}

function emptyPlayer(userId: string): PlayerState {
  return {
    userId,
    questionIndex: 0,
    score: 0,
    answerQuestionIds: [],
  };
}

export class GameManager {
  constructor(
    private roomManager: RoomManager,
    private userManager: UserManager,
    private wsManager: WsManager,
  ) {}

  private onlineTimer?: ReturnType<typeof setTimeout>;

  challengeUser(
    challenger: User,
    payload: { challengedId: string; gameType: GameType; gameMode: GameMode },
  ) {
    const { challengedId, gameType, gameMode } = payload ?? {};

    if (!isGameType(gameType) || !GAME_MODES_BY_TYPE[gameType].includes(gameMode) || !getHandler(gameType, gameMode)) {
      this.error(challenger.id, "Valid game type and mode are required");
      return;
    }

    if (challengedId === challenger.id) {
      this.error(challenger.id, "You cannot challenge yourself");
      return;
    }

    const challenged = this.userManager.getUser(challengedId);
    if (!challenged?.connected) {
      this.error(challenger.id, "Challenged user not found");
      return;
    }

    if (this.activeRoom(challenger.id)) {
      this.error(challenger.id, "You are already in a room");
      return;
    }

    if (this.activeRoom(challengedId)) {
      this.error(challenger.id, "User is already in another room");
      return;
    }

    if (this.roomManager.findChallenge(challenger.id, challengedId)) {
      this.error(challenger.id, "You have already challenged this user in the last 15 seconds");
      return;
    }

    const challenge: RoomChallenge = {
      id: crypto.randomUUID(),
      challenger: publicUser(challenger),
      challenged: publicUser(challenged),
      gameType,
      gameMode,
      createdAt: new Date(),
    };
    this.roomManager.addChallenge(challenge);
    this.wsManager.send(challenged.id, {
      type: WsEvent.ChallengeReceived,
      data: challenge,
    });
    this.wsManager.send(challenger.id, {
      type: WsEvent.ChallengeUser,
      data: challenge,
    });
  }

  acceptChallenge(challenged: User, payload: { challengeId: string }) {
    const challenge = this.roomManager.getChallengeById(payload?.challengeId);
    if (!challenge || challenge.challenged.id !== challenged.id) {
      this.error(challenged.id, "Challenge not found");
      return;
    }

    this.roomManager.removeChallenge(challenge.id);

    if (challenge.createdAt.getTime() < Date.now() - CHALLENGE_TTL_MS) {
      this.error(challenged.id, "Challenge expired");
      return;
    }

    const challenger = this.userManager.getUser(challenge.challenger.id);
    if (!challenger?.connected || this.activeRoom(challenger.id)) {
      this.error(challenged.id, "Challenger is no longer available");
      return;
    }

    if (this.activeRoom(challenged.id)) {
      this.error(challenged.id, "You are already in a room");
      return;
    }

    const room: GameRoom = {
      id: crypto.randomUUID(),
      hostId: challenger.id,
      isPrivate: true,
      origin: "CHALLENGE",
      joinCode: generateJoinCode(),
      gameType: challenge.gameType,
      gameMode: challenge.gameMode,
      gameConfig: getGameConfig(challenge.gameType, challenge.gameMode),
      players: [challenger.id, challenged.id],
      status: "WAITING",
      questions: [],
    };

    this.roomManager.createRoom(room);
    this.roomManager.setPlayerState(room.id, emptyPlayer(challenger.id));
    this.roomManager.setPlayerState(room.id, emptyPlayer(challenged.id));

    this.wsManager.send(challenger.id, {
      type: WsEvent.ChallengeAccepted,
      data: { challengeId: challenge.id, challenged: challenge.challenged },
    });
    this.wsManager.broadcast(room.players, {
      type: WsEvent.CustomRoomCreated,
      data: this.roomPayload(room),
    });
  }

  declineChallenge(challenged: User, payload: { challengeId: string }) {
    const challenge = this.roomManager.getChallengeById(payload?.challengeId);
    if (!challenge || challenge.challenged.id !== challenged.id) {
      this.error(challenged.id, "Challenge not found");
      return;
    }

    this.roomManager.removeChallenge(challenge.id);
    this.wsManager.send(challenge.challenger.id, {
      type: WsEvent.ChallengeDeclined,
      data: { challengeId: challenge.id, challenged: challenge.challenged },
    });
  }

  createCustomRoom(user: User, payload: CreateCustomRoomSchema) {
    const parsed = createCustomRoomSchema.safeParse(payload);
    if (!parsed.success) {
      this.error(user.id, parsed.error.issues[0]?.message ?? "Invalid room config");
      return;
    }

    const { gameType, gameMode, gameConfig } = parsed.data;
    if (!GAME_MODES_BY_TYPE[gameType].includes(gameMode) || !getHandler(gameType, gameMode)) {
      this.error(user.id, "Game mode is not available");
      return;
    }

    if (this.activeRoom(user.id)) {
      this.error(user.id, "You are already in a room");
      return;
    }

    const room: GameRoom = {
      hostId: user.id,
      isPrivate: true,
      origin: "ROOM",
      joinCode: this.uniqueJoinCode(),
      id: crypto.randomUUID(),
      gameType,
      gameMode,
      gameConfig: {
        ...getGameConfig(gameType, gameMode),
        difficulty: gameConfig.difficulty,
        maxPlayersCount: gameConfig.maxPlayers,
        timeLimit: gameConfig.timeLimit * 60,
      },
      players: [user.id],
      status: "WAITING",
      questions: [],
    };

    this.roomManager.createRoom(room);
    this.roomManager.setPlayerState(room.id, emptyPlayer(user.id));
    this.wsManager.send(user.id, {
      type: WsEvent.CustomRoomCreated,
      data: this.roomPayload(room),
    });
  }

  joinCustomRoom(user: User, payload: JoinCustomRoomSchema) {
    const parsed = joinCustomRoomSchema.safeParse(payload);
    if (!parsed.success) {
      this.error(user.id, "Room not found");
      return;
    }

    const room = this.roomManager.getRoomByJoinCode(parsed.data.joinCode.trim().toUpperCase());
    if (!room) {
      this.error(user.id, "Room not found");
      return;
    }
    if (room.players.includes(user.id)) {
      this.reconnect(user);
      return;
    }
    if (room.status !== "WAITING") {
      this.error(user.id, room.status === "FINISHED" ? "Room is finished" : "Game already started");
      return;
    }
    if (room.gameConfig.maxPlayersCount <= room.players.length) {
      this.error(user.id, "Room is full");
      return;
    }
    if (this.activeRoom(user.id)) {
      this.error(user.id, "You are already in a room");
      return;
    }

    room.players.push(user.id);
    this.roomManager.setPlayerState(room.id, emptyPlayer(user.id));
    this.wsManager.broadcast(room.players, {
      type: WsEvent.UserJoinedCustomRoom,
      data: this.roomPayload(room),
    });
  }

  startCustomRoom(user: User, payload: { roomId: string }) {
    const { roomId } = payload;

    const room = this.roomManager.getRoom(roomId);

    if (!room) {
      this.error(user.id, "Room not found");

      return;
    }

    if (room.hostId !== user.id) {
      this.error(user.id, "You are not the host of this room");

      return;
    }

    if (room.status !== "WAITING") {
      this.error(user.id, "Room is not waiting");

      return;
    }

    if (room.players.length < 2) {
      this.error(user.id, "Need at least 2 players");

      return;
    }

    this.beginMatch(room, room.gameType, room.gameMode);
  }

  exitCustomRoom(user: User, payload: { roomId: string }) {
    const { roomId } = payload;
    const room = this.roomManager.getRoom(roomId);
    if (!room) {
      this.error(user.id, "Room not found");
      return;
    }
    if (!room.players.includes(user.id)) {
      this.error(user.id, "You are not in this room");
      return;
    }

    if (room.status === "PLAYING") {
      this.error(user.id, "Game already started");
      return;
    }

    if (room.hostId === user.id) {
      this.roomManager.deleteRoom(room.id);
      this.wsManager.broadcast(room.players, {
        type: WsEvent.ExitCustomRoom,
        data: null,
      });
    } else {
      this.roomManager.removePlayer(room.id, user.id);
      this.wsManager.send(user.id, {
        type: WsEvent.ExitCustomRoom,
        data: null,
      });
      this.wsManager.broadcast(room.players, {
        type: WsEvent.ExitCustomRoom,
        data: this.roomPayload(room),
      });
    }
  }

  play(user: User, gameType: unknown, gameMode: unknown) {
    const existing = this.roomManager.getRoomByUser(user.id);
    if (existing?.status === "FINISHED") {
      this.roomManager.removePlayer(existing.id, user.id);
      if (existing.players.length === 0) {
        this.roomManager.deleteRoom(existing.id);
      }
    } else if (existing) {
      this.reconnect(user);
      return;
    }

    if (!isGameType(gameType)) {
      this.error(user.id, "Valid game type is required");
      return;
    }

    const allowed = GAME_MODES_BY_TYPE[gameType];
    const mode = resolveGameMode(gameType, gameMode);
    if (!allowed.includes(mode)) {
      this.error(user.id, "Valid game mode is required");
      return;
    }

    const handler = getHandler(gameType, mode);
    if (!handler) {
      this.error(user.id, "Game type is not available");
      return;
    }

    const gameConfig = getGameConfig(gameType, mode);
    const available = this.roomManager
      .getRooms()
      .filter(
        (room) =>
          !room.isPrivate &&
          room.gameType === gameType &&
          room.gameMode === mode &&
          room.status === "WAITING" &&
          room.gameConfig.maxPlayersCount > room.players.length,
      )
      .sort((a, b) => a.players.length - b.players.length);

    if (available.length > 0) {
      const room = available[0]!;
      if (!room.players.includes(user.id)) {
        room.players.push(user.id);
      }
      this.roomManager.setPlayerState(room.id, emptyPlayer(user.id));
      this.wsManager.broadcast(room.players, {
        type: WsEvent.UserJoinedGameRoom,
        data: this.roomPayload(room),
      });

      if (room.players.length >= room.gameConfig.maxPlayersCount) {
        this.beginMatch(room, gameType, mode);
      }
      return;
    }

    const room: GameRoom = {
      hostId: user.id,
      isPrivate: false,
      origin: "QUEUE",
      joinCode: undefined,
      id: crypto.randomUUID(),
      gameType,
      gameMode: mode,
      gameConfig,
      players: [user.id],
      status: "WAITING",
      questions: [],
    };
    this.roomManager.createRoom(room);
    this.roomManager.setPlayerState(room.id, emptyPlayer(user.id));
    this.wsManager.send(user.id, {
      type: WsEvent.GameCreated,
      data: this.roomPayload(room),
    });
  }

  answer(
    user: User,
    payload: {
      answer: GameAnswer;
      questionId: number;
      gameId: string;
    },
  ) {
    const { answer, questionId, gameId } = payload;
    const room = this.roomManager.getRoom(gameId);

    if (!room) {
      this.error(user.id, "Game room not found");
      return;
    }

    if (room.endedAt && room.endedAt < Date.now()) {
      this.finishGame(room);
      this.error(user.id, "Game has ended");
      return;
    }

    if (room.status === "FINISHED") {
      this.error(user.id, "Game has ended");
      return;
    }

    if (room.status !== "PLAYING") {
      this.error(user.id, "Game is not playing");
      return;
    }

    if (!room.players.includes(user.id)) {
      this.error(user.id, "User room not found");
      return;
    }

    const roomStates = this.roomManager.getRoomStates(gameId);
    const player = roomStates?.get(user.id);
    if (!player) {
      this.error(user.id, "User room not found");
      return;
    }

    const handler = getHandler(room.gameType, room.gameMode);
    if (!handler) {
      this.error(user.id, "Game type is not available");
      return;
    }

    const result = handler.answer(room, player, answer, questionId);
    if (!result.ok) {
      if (result.error) {
        this.error(user.id, result.error);
      } else {
        this.wsManager.send(user.id, {
          type: WsEvent.AnswerRejected,
          data: { questionId },
        });
      }
      return;
    }

    if (result.broadcastNext) {
      const states = this.roomManager.getRoomStates(room.id);
      if (states && room.currentQuestion) {
        for (const state of states.values()) {
          state.questionIndex = room.currentQuestion.index;
        }
      }
    }

    if (result.scored) {
      this.wsManager.broadcast(room.players, {
        type: WsEvent.UserStats,
        data: this.playerStats(room),
      });
    }

    if (result.finish) {
      this.finishGame(room);
      return;
    }

    if (result.restartPlayerPhase && handler.startPlayerPhase) {
      const ctx = this.phaseContext(room);
      ctx.scheduleFor(
        player.userId,
        () => {
          if (room.status !== "PLAYING") {
            return;
          }
          handler.startPlayerPhase?.(room, player, ctx);
        },
        500,
      );
      return;
    }

    if (handler.startPhases && result.broadcastNext) {
      handler.startPhases(room, this.phaseContext(room));
      return;
    }

    if (result.nextPublic) {
      const message = {
        type: WsEvent.Questions,
        data: { question: result.nextPublic },
      };
      if (result.broadcastNext) {
        this.wsManager.broadcast(room.players, message);
      } else {
        this.wsManager.send(user.id, message);
      }
    }
  }

  leave(user: User) {
    const room = this.roomManager.getRoomByUser(user.id);
    if (!room || room.status === "PLAYING" || room.status === "FINISHED") {
      return;
    }

    if (room.isPrivate) {
      this.exitCustomRoom(user, { roomId: room.id });
      return;
    }

    this.roomManager.removePlayer(room.id, user.id);
    room.status = "WAITING";
    if (room.startTimer) {
      clearTimeout(room.startTimer);
      room.startTimer = undefined;
    }

    if (room.players.length === 0) {
      this.roomManager.deleteRoom(room.id);
      return;
    }

    this.wsManager.broadcast(room.players, {
      type: WsEvent.GameClose,
      data: { ...this.roomPayload(room), userId: user.id },
    });
  }

  forfeit(user: User) {
    const room = this.roomManager.getRoomByUser(user.id);
    if (!room) {
      return;
    }

    if (room.status !== "PLAYING") {
      this.leave(user);
      return;
    }

    const others = room.players.filter((playerId) => playerId !== user.id);
    if (others.length <= 1) {
      this.finishGame(room, others[0] ?? null);
      return;
    }

    const stats = this.playerStats(room);
    this.roomManager.removePlayer(room.id, user.id);
    this.wsManager.send(user.id, {
      type: WsEvent.GameFinished,
      data: {
        roomId: room.id,
        stats,
        winnerId: winnerIdFromStats(toPlayerStats(this.playerStats(room))),
      },
    });
    this.wsManager.broadcast(room.players, {
      type: WsEvent.UserStats,
      data: this.playerStats(room),
    });
  }

  onDisconnect(user: User) {
    const room = this.roomManager.getRoomByUser(user.id);
    if (!room) {
      this.userManager.removeUser(user.id);
      return;
    }

    if (room.status !== "WAITING" && room.status !== "STARTING") {
      return;
    }

    if (!room.isPrivate) {
      this.leave(user);
      return;
    }

    const anyoneConnected = room.players.some(
      (playerId) => this.userManager.getUser(playerId)?.connected,
    );
    if (!anyoneConnected) {
      this.roomManager.deleteRoom(room.id);
    }
  }

  reconnect(user: User) {
    const room = this.roomManager.getRoomByUser(user.id);
    if (!room) {
      return;
    }

    if (room.status === "WAITING") {
      this.wsManager.send(user.id, {
        type: WsEvent.GameCreated,
        data: this.roomPayload(room),
      });
      return;
    }

    if (room.status === "STARTING") {
      this.wsManager.send(user.id, {
        type: WsEvent.GameReady,
        data: this.roomPayload(room),
      });
      return;
    }

    if (room.status === "FINISHED") {
      this.wsManager.send(user.id, {
        type: WsEvent.GameReconnected,
        data: {
          ...this.roomPayload(room),
          stats: this.playerStats(room),
        },
      });
      return;
    }

    const player = this.roomManager.getRoomStates(room.id)?.get(user.id);
    const handler = getHandler(room.gameType, room.gameMode);
    const question =
      player && handler ? handler.publicQuestion(room, player) : undefined;

    this.wsManager.send(user.id, {
      type: WsEvent.GameReconnected,
      data: {
        ...this.roomPayload(room),
        stats: this.playerStats(room),
        question,
      },
    });
  }

  finishGame(room: GameRoom, winnerId?: string | null) {
    if (room.status !== "PLAYING") {
      return;
    }

    this.roomManager.clearTimers(room);
    room.status = "FINISHED";
    const stats = this.playerStats(room);
    this.wsManager.broadcast(room.players, {
      type: WsEvent.GameFinished,
      data: {
        roomId: room.id,
        stats,
        ...(winnerId !== undefined ? { winnerId } : {}),
      },
    });

    void this.saveGame(
      room,
      stats,
      winnerId !== undefined ? winnerId : winnerIdFromStats(toPlayerStats(stats)),
    );

    room.gcTimer = setTimeout(() => {
      this.roomManager.deleteRoom(room.id);
    }, FINISH_GC_MS);
  }

  broadcastOnline() {
    if (this.onlineTimer) {
      return;
    }
    this.onlineTimer = setTimeout(() => {
      this.onlineTimer = undefined;
      this.wsManager.broadcastAll({
        type: WsEvent.OnlineUsers,
        data: this.userManager.publicUsers(),
      });
    }, ONLINE_BROADCAST_MS);
  }

  private async saveGame(room: GameRoom, stats: RawStat[], winnerId: string | null) {
    try {
      await prisma.$transaction([
        prisma.game.create({
          data: {
            id: room.id,
            type: room.gameType,
            mode: room.gameMode,
            status: "FINISHED",
            origin: room.origin,
            winnerId,
            config: room.gameConfig,
            timeLimit: room.gameConfig.timeLimit,
            startedAt: room.startedAt ? new Date(room.startedAt) : null,
            endedAt: new Date(),
            players: {
              create: stats.map((stat) => ({
                userId: stat.userId,
                score: stat.score,
                questionsAnswered: stat.totalAnsweredQuestions ?? 0,
              })),
            },
          },
        }),
        ...stats.map((stat) => {
          const win = winnerId === stat.userId ? 1 : 0;
          const draw = winnerId === null ? 1 : 0;
          const loss = 1 - win - draw;
          return prisma.$executeRaw`
            INSERT INTO "UserGameStats" ("userId", "type", "mode", "played", "wins", "losses", "draws", "bestScore", "totalScore", "updatedAt")
            VALUES (${stat.userId}, ${room.gameType}::"GameType", ${room.gameMode}::"GameMode", 1, ${win}, ${loss}, ${draw}, ${stat.score}, ${stat.score}, NOW())
            ON CONFLICT ("userId", "mode") DO UPDATE SET
              "played" = "UserGameStats"."played" + 1,
              "wins" = "UserGameStats"."wins" + EXCLUDED."wins",
              "losses" = "UserGameStats"."losses" + EXCLUDED."losses",
              "draws" = "UserGameStats"."draws" + EXCLUDED."draws",
              "bestScore" = GREATEST("UserGameStats"."bestScore", EXCLUDED."bestScore"),
              "totalScore" = "UserGameStats"."totalScore" + EXCLUDED."totalScore",
              "updatedAt" = NOW()`;
        }),
      ]);
    } catch (error) {
      console.error(`Failed to save game ${room.id}`, error);
    }
  }

  private error(userId: string, message: string) {
    this.wsManager.send(userId, { type: WsEvent.Error, data: message });
  }

  private activeRoom(userId: string) {
    const room = this.roomManager.getRoomByUser(userId);
    return room && room.status !== "FINISHED" ? room : undefined;
  }

  private uniqueJoinCode() {
    let code = generateJoinCode();
    while (this.roomManager.getRoomByJoinCode(code)) {
      code = generateJoinCode();
    }
    return code;
  }

  private beginMatch(room: GameRoom, gameType: GameType, gameMode: GameMode) {
    const handler = getHandler(gameType, gameMode);
    if (!handler) {
      return;
    }

    for (const playerId of room.players) {
      if (!this.roomManager.getRoomStates(room.id)?.has(playerId)) {
        this.roomManager.setPlayerState(room.id, emptyPlayer(playerId));
      }
    }

    room.status = "STARTING";
    this.wsManager.broadcast(room.players, {
      type: WsEvent.GameReady,
      data: this.roomPayload(room),
    });

    room.startTimer = setTimeout(() => {
      if (room.status !== "STARTING") {
        return;
      }
      this.startPlaying(room, handler);
    }, START_DELAY_MS);
  }

  private startPlaying(
    room: GameRoom,
    handler: NonNullable<ReturnType<typeof getHandler>>,
  ) {
    room.status = "PLAYING";
    room.startedAt = Date.now();
    room.endedAt = room.startedAt + room.gameConfig.timeLimit * 1000;
    handler.prepare(room);

    this.wsManager.broadcast(room.players, {
      type: WsEvent.GameStarting,
      data: this.roomPayload(room),
    });

    const ctx = this.phaseContext(room);
    if (handler.startPlayerPhase) {
      const states = this.roomManager.getRoomStates(room.id);
      if (states) {
        for (const player of states.values()) {
          handler.startPlayerPhase(room, player, ctx);
        }
      }
    } else if (handler.startPhases) {
      handler.startPhases(room, ctx);
    } else {
      const states = this.roomManager.getRoomStates(room.id);
      if (states) {
        for (const [playerId, player] of states) {
          const question = handler.publicQuestion(room, player);
          if (question) {
            this.wsManager.send(playerId, {
              type: WsEvent.Questions,
              data: { question },
            });
          }
        }
      }
    }

    const remaining = Math.max((room.endedAt ?? Date.now()) - Date.now(), 0);
    room.endTimer = setTimeout(() => {
      this.finishGame(room);
    }, remaining);
  }

  private phaseContext(room: GameRoom): PhaseContext {
    if (!room.playerPhaseTimers) {
      room.playerPhaseTimers = new Map();
    }
    return {
      broadcast: (message) => this.wsManager.broadcast(room.players, message),
      send: (userId, message) => this.wsManager.send(userId, message),
      schedulePhase: (fn, ms) => {
        if (room.phaseTimer) {
          clearTimeout(room.phaseTimer);
        }
        room.phaseTimer = setTimeout(fn, ms);
      },
      clearPhase: () => {
        if (room.phaseTimer) {
          clearTimeout(room.phaseTimer);
          room.phaseTimer = undefined;
        }
      },
      scheduleFor: (userId, fn, ms) => {
        const previous = room.playerPhaseTimers?.get(userId);
        if (previous) {
          clearTimeout(previous);
        }
        room.playerPhaseTimers?.set(userId, setTimeout(fn, ms));
      },
      clearFor: (userId) => {
        const previous = room.playerPhaseTimers?.get(userId);
        if (previous) {
          clearTimeout(previous);
          room.playerPhaseTimers?.delete(userId);
        }
      },
    };
  }

  private playerStats(room: GameRoom): RawStat[] {
    const states = this.roomManager.getRoomStates(room.id);
    return room.players.map((playerId) => {
      const state = states?.get(playerId);
      return {
        userId: playerId,
        score: state?.score ?? 0,
        totalAnsweredQuestions: state?.answerQuestionIds.length ?? 0,
      };
    });
  }

  private roomPayload(room: GameRoom): RoomPayload {
    return {
      id: room.id,
      gameType: room.gameType,
      gameMode: room.gameMode,
      isPrivate: room.isPrivate,
      joinCode: room.joinCode,
      hostId: room.hostId,
      gameConfig: room.gameConfig,
      players: room.players
        .map((id) => this.userManager.getUser(id))
        .filter((user): user is User => Boolean(user))
        .map(publicUser),
      status: room.status as RoomStatus,
      startedAt: room.startedAt,
      endedAt: room.endedAt,
    };
  }
}
