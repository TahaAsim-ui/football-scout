import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 1) {
    return NextResponse.json([]);
  }

  const players = await prisma.player.findMany({
    where: {
      name: { contains: q, mode: "insensitive" },
    },
    take: 10,
    select: {
      id: true,
      name: true,
      age: true,
      position: true,
      nationality: true,
      marketValue: true,
      club: { select: { name: true, league: { select: { name: true } } } },
    },
    orderBy: { marketValue: "desc" },
  });

  return NextResponse.json(players);
}
