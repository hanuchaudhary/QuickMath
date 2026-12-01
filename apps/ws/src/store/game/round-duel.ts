import type { GameAnswer, PublicQuestion, RoundKind } from "@quickmath/common";
import type { RoundGenerator, RoundSpec } from "../../utils/rounds";
import type {
  AnswerResult,
  GameModeHandler,
  GameRoom,
  PhaseContext,
  PlayerState,
} from "../../utils/types";

export class RoundDuel implements GameModeHandler {
  constructor(
    private kind: RoundKind,
    private generate: RoundGenerator,
  ) {}

  prepare(room: GameRoom) {
    room.rounds = [];
  }

  publicQuestion(room: GameRoom, player: PlayerState): PublicQuestion {
    const index = player.questionIndex;
    const round = this.round(room, index);
    const revealing = player.memoryPhase === "memorize";
    return {
      ...round.question,
      ...(revealing ? round.reveal : {}),
      id: index,
      index,
      kind: this.kind,
      progress: player.progress ?? 0,
      ...(round.revealMs
        ? {
            phase: revealing ? "memorize" : "recall",
            phaseEndsAt: player.memoryPhaseEndsAt,
          }
        : {}),
    };
  }

  startPlayerPhase(room: GameRoom, player: PlayerState, ctx: PhaseContext) {
    const round = this.round(room, player.questionIndex);
    ctx.clearFor(player.userId);
    player.progress = 0;
    const send = () =>
      ctx.send(player.userId, {
        type: "QUESTIONS",
        data: { question: this.publicQuestion(room, player) },
      });

    if (!round.revealMs) {
      player.memoryPhase = undefined;
      send();
      return;
    }

    const index = player.questionIndex;
    player.memoryPhase = "memorize";
    player.memoryPhaseEndsAt = Date.now() + round.revealMs;
    send();
    ctx.scheduleFor(
      player.userId,
      () => {
        if (room.status !== "PLAYING" || player.questionIndex !== index) {
          return;
        }
        player.memoryPhase = "recall";
        player.memoryPhaseEndsAt = undefined;
        send();
      },
      round.revealMs,
    );
  }

  answer(
    room: GameRoom,
    player: PlayerState,
    answer: GameAnswer,
    questionId: number,
  ): AnswerResult {
    if (questionId !== player.questionIndex) {
      return { ok: false, error: "Question not found" };
    }
    if (player.memoryPhase === "memorize") {
      return { ok: false };
    }

    const round = this.round(room, player.questionIndex);
    const result = round.check(answer, player.progress ?? 0);
    if (result === "wrong") {
      return { ok: false };
    }
    if (result === "progress") {
      player.progress = (player.progress ?? 0) + 1;
      return { ok: true };
    }

    player.score += 1;
    player.answerQuestionIds.push(questionId);
    player.questionIndex += 1;

    if (this.round(room, player.questionIndex).revealMs) {
      return { ok: true, scored: true, restartPlayerPhase: true };
    }

    player.progress = 0;
    player.memoryPhase = undefined;
    return {
      ok: true,
      scored: true,
      nextPublic: this.publicQuestion(room, player),
    };
  }

  private round(room: GameRoom, index: number): RoundSpec {
    const rounds = (room.rounds ??= []);
    while (rounds.length <= index) {
      rounds.push(this.generate(rounds.length, room.gameConfig.difficulty));
    }
    return rounds[index]!;
  }
}
