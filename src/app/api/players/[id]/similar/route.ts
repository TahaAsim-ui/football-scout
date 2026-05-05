import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeSimilarity,
  buildExplanation,
  PlayerWithRelations,
  SimilarityFilters,
} from "@/lib/similarity";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sp = req.nextUrl.searchParams;

  const filters: SimilarityFilters = {
    maxAge: sp.get("maxAge") ? parseInt(sp.get("maxAge")!) : undefined,
    maxMarketValue: sp.get("maxValue")
      ? parseInt(sp.get("maxValue")!) * 1000
      : undefined,
    leagues: sp.get("leagues") ? sp.get("leagues")!.split(",") : undefined,
    position: sp.get("position") ?? undefined,
    underratedOnly: sp.get("underrated") === "1",
  };

  const [target, allPlayers] = await Promise.all([
    prisma.player.findUnique({
      where: { id: parseInt(id) },
      include: { club: { include: { league: true } }, vector: true, seasonStats: true },
    }),
    prisma.player.findMany({
      include: { club: { include: { league: true } }, vector: true, seasonStats: true },
    }),
  ]);

  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const typed = target as unknown as PlayerWithRelations;

  const results = allPlayers
    .map((p) => {
      const candidate = p as unknown as PlayerWithRelations;
      const score = computeSimilarity(typed, candidate, filters);
      if (score === null) return null;
      return {
        player: {
          id: p.id,
          name: p.name,
          age: p.age,
          position: p.position,
          nationality: p.nationality,
          marketValue: p.marketValue,
          styleTags: p.styleTags,
          club: { name: p.club.name, league: { name: p.club.league.name, tier: p.club.league.tier } },
          vector: p.vector,
          seasonStats: p.seasonStats,
        },
        score,
        explanation: buildExplanation(typed, candidate, score),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b!.score - a!.score)
    .slice(0, 10);

  return NextResponse.json(results);
}
