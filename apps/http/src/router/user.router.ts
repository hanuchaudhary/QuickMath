import { Router, type Request, type Response } from "express";
import { prisma } from "@quickmath/db";
import { updateProfileSchema } from "@quickmath/common";
import { authMiddleware } from "../utils/middleware";
import { serializeGame } from "./game.router";

export const userRouter = Router();

userRouter.use(authMiddleware);

userRouter.get("/me", async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });
    if (!user) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
    res.status(200).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

userRouter.patch("/me", async (req: Request, res: Response) => {
  try {
    const { success, data, error } = updateProfileSchema.safeParse(req.body);
    if (!success) {
      res.status(400).json({ message: error.issues[0]?.message });
      return;
    }

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(data.avatar !== undefined ? { avatar: data.avatar } : {}),
      },
    });

    res.status(200).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

async function userStats(userId: string) {
  const modes = await prisma.userGameStats.findMany({
    where: { userId },
    orderBy: { played: "desc" },
  });
  const totals = modes.reduce(
    (sum, row) => ({
      gamesPlayed: sum.gamesPlayed + row.played,
      wins: sum.wins + row.wins,
      losses: sum.losses + row.losses,
      draws: sum.draws + row.draws,
      totalScore: sum.totalScore + row.totalScore,
    }),
    { gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalScore: 0 },
  );
  const [above] = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*) AS count FROM (
      SELECT "userId", SUM("wins") AS wins FROM "UserGameStats" GROUP BY "userId"
    ) t WHERE t.wins > ${totals.wins}`;
  return {
    stats: { ...totals, rank: Number(above?.count ?? 0) + 1 },
    modes: modes.map((row) => ({
      type: row.type,
      mode: row.mode,
      played: row.played,
      wins: row.wins,
      losses: row.losses,
      draws: row.draws,
      bestScore: row.bestScore,
      totalScore: row.totalScore,
    })),
  };
}

userRouter.get("/me/stats", async (req: Request, res: Response) => {
  try {
    res.status(200).json(await userStats(req.user!.id));
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

userRouter.get("/:username", async (req: Request, res: Response) => {
  try {
    const username = decodeURIComponent(req.params.username as string).trim();
    const profile = await prisma.user.findUnique({
      where: { username },
    });
    if (!profile) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const [summary, players] = await Promise.all([
      userStats(profile.id),
      prisma.gamePlayer.findMany({
        where: { userId: profile.id, game: { status: "FINISHED" } },
        select: {
          game: {
            select: {
              id: true,
              type: true,
              mode: true,
              status: true,
              startedAt: true,
              endedAt: true,
              timeLimit: true,
              createdAt: true,
              winnerId: true,
              players: {
                select: {
                  score: true,
                  questionsAnswered: true,
                  user: {
                    select: { id: true, username: true, avatar: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { joinedAt: "desc" },
        take: 20,
      }),
    ]);

    res.status(200).json({
      user: {
        id: profile.id,
        username: profile.username,
        avatar: profile.avatar,
        createdAt: profile.createdAt,
        ...(profile.id === req.user!.id ? { email: profile.email } : {}),
      },
      ...summary,
      games: players.map((p) => serializeGame(p.game, profile.id)),
    });
  } catch (err) {
    console.error("Profile lookup failed", err);
    res.status(500).json({ message: "Internal server error" });
  }
});
