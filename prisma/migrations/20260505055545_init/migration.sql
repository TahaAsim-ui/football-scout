-- CreateTable
CREATE TABLE "League" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "tier" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "League_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Club" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "leagueId" INTEGER NOT NULL,

    CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Player" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "position" TEXT NOT NULL,
    "clubId" INTEGER NOT NULL,
    "nationality" TEXT NOT NULL,
    "marketValue" INTEGER NOT NULL,
    "styleTags" TEXT[],

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerSeasonStats" (
    "id" SERIAL NOT NULL,
    "playerId" INTEGER NOT NULL,
    "season" TEXT NOT NULL,
    "appearances" INTEGER NOT NULL,
    "minutesPlayed" INTEGER NOT NULL,
    "goals" INTEGER NOT NULL,
    "assists" INTEGER NOT NULL,
    "xG" DOUBLE PRECISION NOT NULL,
    "xA" DOUBLE PRECISION NOT NULL,
    "passAccuracy" DOUBLE PRECISION NOT NULL,
    "progressivePasses" INTEGER NOT NULL,
    "progressiveCarries" INTEGER NOT NULL,
    "pressures" INTEGER NOT NULL,
    "tacklesWon" INTEGER NOT NULL,
    "interceptions" INTEGER NOT NULL,
    "aerialDuelsWon" DOUBLE PRECISION NOT NULL,
    "shotsOnTarget" DOUBLE PRECISION NOT NULL,
    "keyPasses" INTEGER NOT NULL,
    "dribbleSuccess" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "PlayerSeasonStats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerVector" (
    "id" SERIAL NOT NULL,
    "playerId" INTEGER NOT NULL,
    "attackingOutput" DOUBLE PRECISION NOT NULL,
    "creativity" DOUBLE PRECISION NOT NULL,
    "ballProgression" DOUBLE PRECISION NOT NULL,
    "defensiveWork" DOUBLE PRECISION NOT NULL,
    "pressing" DOUBLE PRECISION NOT NULL,
    "efficiency" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "PlayerVector_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayerSeasonStats_playerId_key" ON "PlayerSeasonStats"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerVector_playerId_key" ON "PlayerVector"("playerId");

-- AddForeignKey
ALTER TABLE "Club" ADD CONSTRAINT "Club_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSeasonStats" ADD CONSTRAINT "PlayerSeasonStats_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerVector" ADD CONSTRAINT "PlayerVector_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
