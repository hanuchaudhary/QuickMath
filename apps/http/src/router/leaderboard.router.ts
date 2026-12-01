import { Router, type Request, type Response } from "express";
import { prisma } from "@quickmath/db";
import { isGameMode } from "@quickmath/common";

export const leaderboardRouter = Router();

type Row = {
  id: string;
  username: string;
  avatar: string;
  played: number;
  wins: number;
  bestScore: number;
};

leaderboardRouter.get("/", async (req: Request, res: Response) => {
  try {
    const mode = isGameMode(req.query.mode) ? req.query.mode : null;
    const rows =
      req.query.by === "best"
        ? await prisma.$queryRaw<Row[]>`
            SELECT u."id", u."username", u."avatar",
                   SUM(s."played")::int AS "played",
                   SUM(s."wins")::int AS "wins",
                   MAX(s."bestScore")::int AS "bestScore"
            FROM "UserGameStats" s
            JOIN "User" u ON u."id" = s."userId"
            WHERE ${mode}::text IS NULL OR s."mode"::text = ${mode}
            GROUP BY u."id"
            ORDER BY "bestScore" DESC, "wins" DESC
            LIMIT 20`
        : await prisma.$queryRaw<Row[]>`
            SELECT u."id", u."username", u."avatar",
                   SUM(s."played")::int AS "played",
                   SUM(s."wins")::int AS "wins",
                   MAX(s."bestScore")::int AS "bestScore"
            FROM "UserGameStats" s
            JOIN "User" u ON u."id" = s."userId"
            WHERE ${mode}::text IS NULL OR s."mode"::text = ${mode}
            GROUP BY u."id"
            ORDER BY "wins" DESC, "played" ASC
            LIMIT 20`;

    res.status(200).json({
      leaderboard: rows.map((row, index) => ({
        rank: index + 1,
        user: { id: row.id, username: row.username, avatar: row.avatar },
        played: row.played,
        wins: row.wins,
        bestScore: row.bestScore,
      })),
    });
  } catch (error) {
    console.error("Leaderboard lookup failed", error);
    res.status(500).json({ message: "Internal server error" });
  }
});
