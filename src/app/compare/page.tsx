"use client";

import { useState } from "react";
import Link from "next/link";
import DnaRadar from "@/components/DnaRadar";

type PlayerFull = {
  id: number;
  name: string;
  age: number;
  position: string;
  nationality: string;
  marketValue: number;
  styleTags: string[];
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
    keyPasses: number;
    dribbleSuccess: number;
  } | null;
};

type CompareResult = {
  playerA: PlayerFull;
  playerB: PlayerFull;
  summary: string;
};

const STAT_ROWS = [
  { key: "appearances", label: "Appearances" },
  { key: "minutesPlayed", label: "Minutes" },
  { key: "goals", label: "Goals" },
  { key: "assists", label: "Assists" },
  { key: "xG", label: "xG" },
  { key: "xA", label: "xA" },
  { key: "passAccuracy", label: "Pass Acc." },
  { key: "keyPasses", label: "Key Passes" },
  { key: "progressivePasses", label: "Prog. Passes" },
  { key: "progressiveCarries", label: "Prog. Carries" },
  { key: "pressures", label: "Pressures" },
  { key: "tacklesWon", label: "Tackles Won" },
  { key: "interceptions", label: "Interceptions" },
  { key: "dribbleSuccess", label: "Dribble %" },
] as const;

function fmt(key: string, val: number): string {
  if (key === "passAccuracy" || key === "dribbleSuccess") return `${val.toFixed(1)}%`;
  if (key === "xG" || key === "xA") return val.toFixed(1);
  if (key === "minutesPlayed") return val.toLocaleString();
  return String(val);
}

export default function ComparePage() {
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function compare() {
    if (!idA || !idB) {
      setError("Enter both player IDs");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch(`/api/compare?playerA=${idA}&playerB=${idB}`);
    if (!res.ok) {
      setError("Could not load players");
      setLoading(false);
      return;
    }
    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  const a = result?.playerA;
  const b = result?.playerB;

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <nav className="border-b border-zinc-800 px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-sm text-zinc-400 hover:text-white transition">
          ← Home
        </Link>
        <span className="font-bold text-white tracking-tight">
          Smart<span className="text-emerald-400">Scout</span>
        </span>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-2">Compare Players</h1>
        <p className="text-zinc-400 text-sm mb-8">
          Enter the player IDs from their profile URLs to compare side by side.
        </p>

        <div className="flex gap-3 mb-8 flex-wrap">
          <input
            className="bg-zinc-800 text-white border border-zinc-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 w-40"
            placeholder="Player A ID"
            value={idA}
            onChange={(e) => setIdA(e.target.value)}
          />
          <span className="text-zinc-600 self-center font-bold text-lg">vs</span>
          <input
            className="bg-zinc-800 text-white border border-zinc-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500 w-40"
            placeholder="Player B ID"
            value={idB}
            onChange={(e) => setIdB(e.target.value)}
          />
          <button
            onClick={compare}
            disabled={loading}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-medium px-6 rounded-lg transition"
          >
            {loading ? "Loading..." : "Compare"}
          </button>
        </div>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {result && a && b && (
          <div>
            {/* Summary */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-8">
              <p className="text-zinc-300 text-sm leading-relaxed">{result.summary}</p>
            </div>

            {/* Headers */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              {[a, b].map((p, i) => (
                <div key={i} className={`border rounded-xl p-5 ${i === 0 ? "border-emerald-800 bg-emerald-950/20" : "border-violet-800 bg-violet-950/20"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono bg-zinc-800 text-zinc-300 rounded px-1.5 py-0.5">
                      {p.position}
                    </span>
                    <span className="text-xs text-zinc-500">{p.nationality}</span>
                  </div>
                  <h2 className="text-xl font-bold mb-0.5">{p.name}</h2>
                  <p className="text-zinc-400 text-sm">
                    {p.club.name} · {p.club.league.name} · Age {p.age}
                  </p>
                  <p className={`text-2xl font-bold font-mono mt-2 ${i === 0 ? "text-emerald-400" : "text-violet-400"}`}>
                    €{(p.marketValue / 1000).toFixed(0)}M
                  </p>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {p.styleTags.slice(0, 3).map((t) => (
                      <span key={t} className="text-xs bg-zinc-800 text-zinc-500 rounded-full px-2 py-0.5">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Radar */}
            {a.vector && b.vector && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-8">
                <h3 className="text-sm font-semibold text-zinc-300 mb-4 uppercase tracking-widest">
                  DNA Comparison
                </h3>
                <div className="flex gap-4 mb-3 justify-center text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                    <span className="text-zinc-400">{a.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-violet-500 inline-block" />
                    <span className="text-zinc-400">{b.name}</span>
                  </span>
                </div>
                <DnaRadar
                  vector={a.vector}
                  compareVector={b.vector}
                  name={a.name}
                  compareName={b.name}
                />
              </div>
            )}

            {/* Stat Table */}
            {a.seasonStats && b.seasonStats && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800">
                      <th className="text-left px-5 py-3 text-emerald-400 font-semibold">
                        {a.name}
                      </th>
                      <th className="text-center px-5 py-3 text-zinc-500 font-medium text-xs uppercase tracking-widest">
                        Stat
                      </th>
                      <th className="text-right px-5 py-3 text-violet-400 font-semibold">
                        {b.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {STAT_ROWS.map(({ key, label }) => {
                      const valA = a.seasonStats![key] as number;
                      const valB = b.seasonStats![key] as number;
                      const aWins = valA > valB;
                      const bWins = valB > valA;
                      return (
                        <tr key={key} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                          <td className={`px-5 py-2.5 font-mono text-sm ${aWins ? "text-emerald-400 font-bold" : "text-zinc-300"}`}>
                            {fmt(key, valA)}
                          </td>
                          <td className="px-5 py-2.5 text-center text-zinc-500 text-xs">
                            {label}
                          </td>
                          <td className={`px-5 py-2.5 text-right font-mono text-sm ${bWins ? "text-violet-400 font-bold" : "text-zinc-300"}`}>
                            {fmt(key, valB)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
