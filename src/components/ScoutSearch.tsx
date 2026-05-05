"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ResultItem = {
  player: {
    id: number;
    name: string;
    age: number;
    position: string;
    nationality: string;
    marketValue: number;
    styleTags: string[];
    club: { name: string; league: { name: string; tier: number } };
    vector: Record<string, number> | null;
  };
  score: number;
  explanation: string;
};

const EXAMPLES = [
  "Find me a cheaper right winger similar to Saka under 23",
  "Pacy striker under 22 cheaper than £60M",
  "Find alternatives to Pedri",
  "Find me a cheaper Musiala",
  "Creative midfielder",
  "Players like Leao",
];

export default function ScoutSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function search(overrideQuery?: string) {
    const trimmed = (overrideQuery ?? query).trim();
    if (!trimmed) return;

    setLoading(true);
    setResults([]);
    setMessage("");

    try {
      const res = await fetch("/api/scout-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!res.ok) throw new Error("Scout search failed");

      const data = await res.json();
      setResults(data.results ?? []);
      setMessage(
        data.message ??
          ((data.results?.length ?? 0) === 0
            ? "No matching players found."
            : "")
      );
    } catch {
      setMessage("Scout search is unavailable right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleExample(ex: string) {
    setQuery(ex);
    search(ex);
  }

  return (
    <div className="w-full max-w-2xl">
      <div className="flex gap-2">
        <input
          className="flex-1 bg-zinc-800 text-white placeholder-zinc-500 border border-zinc-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-500 transition"
          placeholder='Try: "Find me a cheaper Musiala" or "Creative midfielder"...'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
        />
        <button
          onClick={() => search()}
          disabled={loading}
          className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium px-5 rounded-lg transition"
        >
          {loading ? "Searching..." : "Scout"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => handleExample(ex)}
            className="text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-800 hover:bg-zinc-700 px-3 py-1 rounded-full transition"
          >
            {ex}
          </button>
        ))}
      </div>

      {message && (
        <p className="text-zinc-400 text-sm mt-4">{message}</p>
      )}

      {results.length > 0 && (
        <div className="mt-5 space-y-3">
          {results.map((r) => (
            <div
              key={r.player.id}
              className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 hover:border-zinc-600 transition cursor-pointer"
              onClick={() => router.push(`/player/${r.player.id}`)}
            >
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <span className="text-xs bg-zinc-700 text-zinc-300 rounded px-1.5 py-0.5 font-mono">
                  {r.player.position}
                </span>
                <span className="text-white font-semibold">{r.player.name}</span>
                <span className="text-zinc-500 text-sm">
                  {r.player.age}y · {r.player.club.name}
                </span>
                <span className="ml-auto text-emerald-400 font-mono text-sm">
                  €{(r.player.marketValue / 1000).toFixed(0)}M
                </span>
                <span className="text-violet-400 text-xs font-mono">
                  {Math.round(r.score * 100)}%
                </span>
              </div>
              <p className="text-zinc-400 text-xs">{r.explanation}</p>
              {r.player.styleTags.length > 0 && (
                <div className="flex gap-1 mt-2 flex-wrap">
                  {r.player.styleTags.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="text-xs bg-zinc-800 text-zinc-400 rounded px-2 py-0.5"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
