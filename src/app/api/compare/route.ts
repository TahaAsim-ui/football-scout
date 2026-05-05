import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { compareVectors, PlayerWithRelations } from "@/lib/similarity";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const idA = sp.get("playerA");
  const idB = sp.get("playerB");

  if (!idA || !idB) {
    return NextResponse.json({ error: "playerA and playerB required" }, { status: 400 });
  }

  const [a, b] = await Promise.all([
    prisma.player.findUnique({
      where: { id: parseInt(idA) },
      include: { club: { include: { league: true } }, seasonStats: true, vector: true },
    }),
    prisma.player.findUnique({
      where: { id: parseInt(idB) },
      include: { club: { include: { league: true } }, seasonStats: true, vector: true },
    }),
  ]);

  if (!a || !b) {
    return NextResponse.json({ error: "One or both players not found" }, { status: 404 });
  }

  const summary = compareVectors(
    a as unknown as PlayerWithRelations,
    b as unknown as PlayerWithRelations
  );

  return NextResponse.json({ playerA: a, playerB: b, summary });
}
