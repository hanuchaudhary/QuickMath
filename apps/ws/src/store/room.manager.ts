import type { RoomChallenge } from "@quickmath/common";
import type { GameRoom, PlayerState } from "../utils/types";

export const CHALLENGE_TTL_MS = 1000 * 15;

export class RoomManager {
  private rooms: Map<string, GameRoom> = new Map();
  private roomStates: Map<string, Map<string, PlayerState>> = new Map();
  private userRooms: Map<string, string> = new Map();
  private roomChallenges: Map<string, RoomChallenge> = new Map();
  private joinCodes: Map<string, string> = new Map();

  addChallenge(challenge: RoomChallenge) {
    this.pruneChallenges();
    this.roomChallenges.set(challenge.id, challenge);
  }

  findChallenge(challengerId: string, challengedId: string) {
    this.pruneChallenges();
    for (const challenge of this.roomChallenges.values()) {
      if (
        challenge.challenger.id === challengerId &&
        challenge.challenged.id === challengedId
      ) {
        return challenge;
      }
    }
    return undefined;
  }

  private pruneChallenges() {
    const cutoff = Date.now() - CHALLENGE_TTL_MS;
    for (const [id, challenge] of this.roomChallenges) {
      if (challenge.createdAt.getTime() < cutoff) {
        this.roomChallenges.delete(id);
      }
    }
  }

  getChallengeById(id: string) {
    return this.roomChallenges.get(id);
  }

  removeChallenge(id: string) {
    this.roomChallenges.delete(id);
  }

  createRoom(room: GameRoom) {
    this.rooms.set(room.id, room);
    if (room.joinCode) {
      this.joinCodes.set(room.joinCode, room.id);
    }
    if (!this.roomStates.has(room.id)) {
      this.roomStates.set(room.id, new Map());
    }
    for (const playerId of room.players) {
      this.userRooms.set(playerId, room.id);
    }
  }

  getRoom(id: string) {
    return this.rooms.get(id);
  }

  getRoomByJoinCode(joinCode: string) {
    const roomId = this.joinCodes.get(joinCode);
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  getRoomByUser(userId: string) {
    const roomId = this.userRooms.get(userId);
    if (!roomId) {
      return undefined;
    }
    return this.rooms.get(roomId);
  }

  deleteRoom(id: string) {
    const room = this.rooms.get(id);
    if (room) {
      for (const playerId of room.players) {
        if (this.userRooms.get(playerId) === id) {
          this.userRooms.delete(playerId);
        }
      }
      this.clearTimers(room);
      if (room.joinCode && this.joinCodes.get(room.joinCode) === id) {
        this.joinCodes.delete(room.joinCode);
      }
    }
    this.rooms.delete(id);
    this.roomStates.delete(id);
  }

  updateRoom(id: string, patch: Partial<GameRoom>) {
    const room = this.rooms.get(id);
    if (!room) {
      return;
    }
    Object.assign(room, patch);
  }

  getRooms() {
    return Array.from(this.rooms.values());
  }

  getRoomStates(id: string) {
    return this.roomStates.get(id);
  }

  setPlayerState(roomId: string, player: PlayerState) {
    let states = this.roomStates.get(roomId);
    if (!states) {
      states = new Map();
      this.roomStates.set(roomId, states);
    }
    states.set(player.userId, player);
    this.userRooms.set(player.userId, roomId);
  }

  removePlayer(roomId: string, userId: string) {
    this.roomStates.get(roomId)?.delete(userId);
    if (this.userRooms.get(userId) === roomId) {
      this.userRooms.delete(userId);
    }
    const room = this.rooms.get(roomId);
    if (room) {
      room.players = room.players.filter((id) => id !== userId);
    }
  }

  clearTimers(room: GameRoom) {
    if (room.startTimer) {
      clearTimeout(room.startTimer);
      room.startTimer = undefined;
    }
    if (room.endTimer) {
      clearTimeout(room.endTimer);
      room.endTimer = undefined;
    }
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = undefined;
    }
    if (room.playerPhaseTimers) {
      for (const timer of room.playerPhaseTimers.values()) {
        clearTimeout(timer);
      }
      room.playerPhaseTimers.clear();
    }
    if (room.gcTimer) {
      clearTimeout(room.gcTimer);
      room.gcTimer = undefined;
    }
  }
}
