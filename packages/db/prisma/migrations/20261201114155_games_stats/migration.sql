-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "GameMode" ADD VALUE 'HIGHER_LOWER';
ALTER TYPE "GameMode" ADD VALUE 'MISSING_NUMBER';
ALTER TYPE "GameMode" ADD VALUE 'NUMBER_RECALL';
ALTER TYPE "GameMode" ADD VALUE 'ECHO_GRID';
ALTER TYPE "GameMode" ADD VALUE 'COLOR_CLASH';
ALTER TYPE "GameMode" ADD VALUE 'ODD_ONE_OUT';
ALTER TYPE "GameMode" ADD VALUE 'NUMBER_HUNT';
ALTER TYPE "GameMode" ADD VALUE 'QUICK_BALANCE';

-- CreateTable
CREATE TABLE "UserGameStats" (
    "userId" TEXT NOT NULL,
    "type" "GameType" NOT NULL,
    "mode" "GameMode" NOT NULL,
    "played" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "bestScore" INTEGER NOT NULL DEFAULT 0,
    "totalScore" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserGameStats_pkey" PRIMARY KEY ("userId","mode")
);

-- CreateIndex
CREATE INDEX "UserGameStats_mode_bestScore_idx" ON "UserGameStats"("mode", "bestScore");

-- CreateIndex
CREATE INDEX "UserGameStats_mode_wins_idx" ON "UserGameStats"("mode", "wins");

-- CreateIndex
CREATE INDEX "Game_createdAt_idx" ON "Game"("createdAt");

-- AddForeignKey
ALTER TABLE "UserGameStats" ADD CONSTRAINT "UserGameStats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill
WITH base AS (
    SELECT p."userId", g."id" AS "gameId", g."type", g."mode", p."score", g."winnerId",
           MAX(p."score") OVER (PARTITION BY g."id") AS "top"
    FROM "GamePlayer" p
    JOIN "Game" g ON g."id" = p."gameId"
    WHERE g."status" = 'FINISHED'
), ranked AS (
    SELECT *, COUNT(*) FILTER (WHERE "score" = "top") OVER (PARTITION BY "gameId") AS "leaders"
    FROM base
), outcome AS (
    SELECT *,
        CASE
            WHEN "winnerId" IS NOT NULL THEN CASE WHEN "winnerId" = "userId" THEN 'W' ELSE 'L' END
            WHEN "leaders" = 1 THEN CASE WHEN "score" = "top" THEN 'W' ELSE 'L' END
            ELSE 'D'
        END AS "result"
    FROM ranked
)
INSERT INTO "UserGameStats" ("userId", "type", "mode", "played", "wins", "losses", "draws", "bestScore", "totalScore", "updatedAt")
SELECT "userId", (ARRAY_AGG("type"))[1], "mode", COUNT(*),
       COUNT(*) FILTER (WHERE "result" = 'W'),
       COUNT(*) FILTER (WHERE "result" = 'L'),
       COUNT(*) FILTER (WHERE "result" = 'D'),
       MAX("score"), SUM("score"), CURRENT_TIMESTAMP
FROM outcome
GROUP BY "userId", "mode";
