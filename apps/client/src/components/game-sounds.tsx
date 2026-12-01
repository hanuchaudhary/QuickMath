import { useEffect, useRef } from "react";
import { usePlaySound } from "@/components/ui/sound";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";

export function GameSounds() {
  const playSound = usePlaySound();
  const userId = useAuthStore((s) => s.user?.id);
  const room = useGameStore((s) => s.room);
  const stats = useGameStore((s) => s.stats);
  const winnerId = useGameStore((s) => s.winnerId);
  const lastShakeAt = useGameStore((s) => s.lastShakeAt);
  const challengeCount = useGameStore((s) => s.challenges.length);

  const status = room ? `${room.id}:${room.status}` : null;
  const lastStatus = useRef(status);
  useEffect(() => {
    const previous = lastStatus.current;
    lastStatus.current = status;
    if (!room || previous === status) return;
    if (room.status === "STARTING") playSound("notification");
    if (room.status === "PLAYING" && previous === `${room.id}:STARTING`) playSound("swoosh");
    if (room.status === "FINISHED" && previous === `${room.id}:PLAYING`) {
      playSound(winnerId === null ? "warning" : winnerId === userId ? "success" : "error");
    }
  }, [status, room, winnerId, userId, playSound]);

  const scores = useRef(new Map<string, number>());
  useEffect(() => {
    for (const stat of stats) {
      const key = `${room?.id}:${stat.userId}`;
      const before = scores.current.get(key) ?? 0;
      scores.current.set(key, stat.score);
      if (stat.score <= before) continue;
      if (stat.userId === userId) playSound("success", { velocity: 0.8 });
      else playSound("chirp");
    }
  }, [stats, room?.id, userId, playSound]);

  useEffect(() => {
    if (lastShakeAt) playSound("error", { velocity: 0.7 });
  }, [lastShakeAt, playSound]);

  const lastChallenges = useRef(challengeCount);
  useEffect(() => {
    if (challengeCount > lastChallenges.current) playSound("notification");
    lastChallenges.current = challengeCount;
  }, [challengeCount, playSound]);

  return null;
}
