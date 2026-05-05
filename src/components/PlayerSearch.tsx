"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type SearchResult = {
  id: number;
  name: string;
  age: number;
  position: string;
  nationality: string;
  marketValue: number;
  club: { name: string; league: { name: string } };
};

export default function PlayerSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length < 2) {
      const t = setTimeout(() => {
        setResults([]);
        setOpen(false);
      }, 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/players/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data);
      setOpen(data.length > 0);
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  function select(id: number) {
    setOpen(false);
    setQuery("");
    router.push(`/player/${id}`);
  }

  return (
    <div ref={ref} className="relative w-full max-w-xl">
      <input
        className="w-full bg-zinc-800 text-white placeholder-zinc-500 border border-zinc-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition"
        placeholder="Search player — e.g. Saka, Mbappe, Pedri..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
      />
      {open && (
        <div className="absolute top-full mt-1 w-full bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden">
          {results.map((p) => (
            <button
              key={p.id}
              className="w-full text-left px-4 py-3 hover:bg-zinc-800 transition flex items-center gap-3"
              onClick={() => select(p.id)}
            >
              <span className="text-xs bg-zinc-700 text-zinc-300 rounded px-1.5 py-0.5 font-mono">
                {p.position}
              </span>
              <span className="text-white font-medium text-sm">{p.name}</span>
              <span className="text-zinc-500 text-xs ml-auto">
                {p.club.name} · {p.club.league.name}
              </span>
              <span className="text-emerald-400 text-xs font-mono">
                €{(p.marketValue / 1000).toFixed(0)}M
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
