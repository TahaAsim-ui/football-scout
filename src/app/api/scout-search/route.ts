import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseScoutQuery } from "@/lib/scoutParser";
import {
  computeSimilarity,
  buildExplanation,
  PlayerWithRelations,
  SimilarityFilters,
  POSITION_GROUP_MEMBERS,
} from "@/lib/similarity";

type DbPlayer = Awaited<ReturnType<typeof prisma.player.findMany>>[0] & {
  club: { name: string; league: { name: string; tier: number } };
  vector: {
    attackingOutput: number;
    creativity: number;
    ballProgression: number;
    defensiveWork: number;
    pressing: number;
    efficiency: number;
  } | null;
  seasonStats: {
    appearances: number;
    minutesPlayed: number;
    goals: number;
    assists: number;
    xG: number;
    xA: number;
    passAccuracy: number;
    progressivePasses: number;
    progressiveCarries: number;
    pressures: number;
    tacklesWon: number;
    interceptions: number;
    aerialDuelsWon: number;
    shotsOnTarget: number;
    keyPasses: number;
    dribbleSuccess: number;
    season: string;
  } | null;
};

function serializePlayer(p: DbPlayer) {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    position: p.position,
    nationality: p.nationality,
    marketValue: p.marketValue,
    styleTags: p.styleTags,
    club: {
      name: p.club.name,
      league: { name: p.club.league.name, tier: p.club.league.tier },
    },
    vector: p.vector,
    seasonStats: p.seasonStats,
  };
}

function fuzzyFindPlayer(name: string, players: DbPlayer[]): DbPlayer | null {
  const needle = name.toLowerCase();

  // Exact substring match first
  const exact = players.find((p) => p.name.toLowerCase().includes(needle));
  if (exact) return exact;

  // Word-level fuzzy: any word in the query (≥4 chars) matches any word in player name
  const needleWords = needle.split(/\s+/).filter((w) => w.length >= 4);
  if (needleWords.length === 0) return null;

  return (
    players.find((p) => {
      const nameWords = p.name.toLowerCase().split(/\s+/);
      return needleWords.some((nw) => nameWords.some((pw) => pw.startsWith(nw) || nw.startsWith(pw)));
    }) ?? null
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const query: string = body.query ?? "";

  const parsed = parseScoutQuery(query);

  const filters: SimilarityFilters = {
    maxAge: parsed.maxAge,
    maxMarketValue: parsed.maxMarketValue,
    position: parsed.position,
    positionGroup: parsed.positionGroup,
    underratedOnly: parsed.underratedOnly,
  };

  const allPlayers = (await prisma.player.findMany({
    include: { club: { include: { league: true } }, vector: true, seasonStats: true },
  })) as unknown as DbPlayer[];

  let targetPlayer: DbPlayer | null = null;
  if (parsed.targetPlayerName) {
    targetPlayer = fuzzyFindPlayer(parsed.targetPlayerName, allPlayers);
  }

  // If a name was parsed but no player found, tell the user
  if (parsed.targetPlayerName && !targetPlayer) {
    return NextResponse.json({
      results: [],
      parsed,
      message: `No player found matching "${parsed.targetPlayerName}". Try using a last name like "Saka", "Pedri", or "Mbappe".`,
    });
  }

  // If nothing at all was parsed, bail early
  if (!targetPlayer && !parsed.position && !parsed.positionGroup && parsed.styleHints.length === 0) {
    return NextResponse.json({
      results: [],
      parsed,
      message: "Could not parse a player, position, or style from your query. Try: \"Find a creative midfielder\" or \"Players like Saka\".",
    });
  }

  let results: Array<{ player: ReturnType<typeof serializePlayer>; score: number; explanation: string }> = [];

  if (targetPlayer) {
    const typed = targetPlayer as unknown as PlayerWithRelations;
    results = allPlayers
      .map((p) => {
        const candidate = p as unknown as PlayerWithRelations;
        const score = computeSimilarity(typed, candidate, filters);
        if (score === null) return null;
        return {
          player: serializePlayer(p),
          score,
          explanation: buildExplanation(typed, candidate, score),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  } else {
    // Position/style-only search
    const allowed = parsed.positionGroup
      ? (POSITION_GROUP_MEMBERS[parsed.positionGroup] ?? [])
      : [];

    results = allPlayers
      .filter((p) => {
        if (parsed.position && p.position !== parsed.position) return false;
        if (allowed.length > 0 && !allowed.includes(p.position)) return false;
        if (filters.maxAge && p.age > filters.maxAge) return false;
        if (filters.maxMarketValue && p.marketValue > filters.maxMarketValue) return false;
        return true;
      })
      .map((p) => {
        const styleScore =
          parsed.styleHints.length > 0
            ? parsed.styleHints.filter((h) => p.styleTags.includes(h)).length /
              parsed.styleHints.length
            : 0;
        const posLabel = parsed.position ?? parsed.positionGroup ?? "player";
        return {
          player: serializePlayer(p),
          score: 0.5 + styleScore * 0.5,
          explanation: `Matches ${posLabel} search${styleScore > 0 ? ` with ${parsed.styleHints.slice(0, 2).join(", ")} profile` : ""}`,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    if (results.length === 0) {
      return NextResponse.json({
        results: [],
        parsed,
        message: "No players matched those filters. Try relaxing the age or value constraints.",
      });
    }
  }

  return NextResponse.json({ results, parsed });
}
