import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { computeSimilarity, buildExplanation, PlayerWithRelations } from "@/lib/similarity";
import DnaRadar from "@/components/DnaRadar";
import PlayerCard from "@/components/PlayerCard";

type Params = { id: string };

const DNA_LABELS: Record<string, string> = {
  attackingOutput: "Attacking Output",
  creativity: "Creativity",
  ballProgression: "Ball Progression",
  defensiveWork: "Defensive Work",
  pressing: "Pressing",
  efficiency: "Efficiency",
};

function DnaBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 80 ? "bg-emerald-500" : value >= 60 ? "bg-amber-500" : "bg-zinc-600";
  return (
    <div className="flex items-center gap-3">
      <span className="text-zinc-400 text-xs w-32 shrink-0">{label}</span>
      <div className="flex-1 bg-zinc-800 rounded-full h-1.5">
        <div
          className={`${color} h-1.5 rounded-full transition-all`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-zinc-300 text-xs font-mono w-7 text-right">
        {Math.round(value)}
      </span>
    </div>
  );
}

export default async function PlayerPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { id } = await params;
  const playerId = parseInt(id);

  const [player, allPlayers] = await Promise.all([
    prisma.player.findUnique({
      where: { id: playerId },
      include: {
        club: { include: { league: true } },
        seasonStats: true,
        vector: true,
      },
    }),
    prisma.player.findMany({
      include: { club: { include: { league: true } }, vector: true, seasonStats: true },
    }),
  ]);

  if (!player) notFound();

  const typedTarget = player as unknown as PlayerWithRelations;

  const similar = allPlayers
    .map((p) => {
      const candidate = p as unknown as PlayerWithRelations;
      const score = computeSimilarity(typedTarget, candidate);
      if (score === null) return null;
      return { player: p, score, explanation: buildExplanation(typedTarget, candidate, score) };
    })
    .filter(Boolean)
    .sort((a, b) => b!.score - a!.score)
    .slice(0, 6);

  const stats = player.seasonStats;
  const vector = player.vector;

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <nav className="border-b border-zinc-800 px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white transition">
          ← Back
        </Link>
        <span className="font-bold text-white tracking-tight">
          Smart<span className="text-emerald-400">Scout</span>
        </span>
        <Link href="/compare" className="text-sm text-zinc-400 hover:text-white transition ml-auto">
          Compare players
        </Link>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-sm bg-zinc-800 text-zinc-300 rounded px-2 py-1 font-mono">
                {player.position}
              </span>
              <span className="text-xs text-zinc-500">{player.nationality}</span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-1">{player.name}</h1>
            <p className="text-zinc-400 text-sm">
              {player.club.name} · {player.club.league.name} · Age {player.age}
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-emerald-400 font-mono">
              €{(player.marketValue / 1000).toFixed(0)}M
            </p>
            <p className="text-zinc-500 text-xs mt-1">Market Value</p>
            <div className="flex gap-2 mt-3 flex-wrap justify-end">
              {player.styleTags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-zinc-800 text-zinc-400 rounded-full px-3 py-1"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
          {/* Player DNA */}
          {vector && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4 uppercase tracking-widest">
                Player DNA
              </h2>
              <DnaRadar vector={vector} name={player.name} />
              <div className="mt-4 space-y-2.5">
                {(Object.keys(DNA_LABELS) as (keyof typeof vector)[]).map((key) => (
                  <DnaBar
                    key={key}
                    label={DNA_LABELS[key]}
                    value={typeof vector[key] === "number" ? (vector[key] as number) : 0}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Season Stats */}
          {stats && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4 uppercase tracking-widest">
                2023/24 Season
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Appearances", value: stats.appearances },
                  { label: "Minutes", value: stats.minutesPlayed.toLocaleString() },
                  { label: "Goals", value: stats.goals },
                  { label: "Assists", value: stats.assists },
                  { label: "xG", value: stats.xG.toFixed(1) },
                  { label: "xA", value: stats.xA.toFixed(1) },
                  { label: "Pass Acc.", value: `${stats.passAccuracy.toFixed(1)}%` },
                  { label: "Key Passes", value: stats.keyPasses },
                  { label: "Prog. Passes", value: stats.progressivePasses },
                  { label: "Prog. Carries", value: stats.progressiveCarries },
                  { label: "Pressures", value: stats.pressures },
                  { label: "Tackles Won", value: stats.tacklesWon },
                  { label: "Interceptions", value: stats.interceptions },
                  { label: "Dribble %", value: `${stats.dribbleSuccess.toFixed(0)}%` },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-zinc-800 rounded-lg p-3">
                    <p className="text-zinc-500 text-xs mb-1">{label}</p>
                    <p className="text-white font-semibold text-lg font-mono">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Similar Players */}
        {similar.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-zinc-300 mb-4 uppercase tracking-widest">
              Similar Players
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {similar.map((item) => (
                <PlayerCard
                  key={item!.player.id}
                  id={item!.player.id}
                  name={item!.player.name}
                  age={item!.player.age}
                  position={item!.player.position}
                  club={item!.player.club.name}
                  league={item!.player.club.league.name}
                  marketValue={item!.player.marketValue}
                  score={item!.score}
                  explanation={item!.explanation}
                  styleTags={item!.player.styleTags}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
