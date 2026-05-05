"use client";

import { useRouter } from "next/navigation";

type Props = {
  id: number;
  name: string;
  age: number;
  position: string;
  club: string;
  league: string;
  marketValue: number;
  score?: number;
  explanation?: string;
  styleTags?: string[];
};

export default function PlayerCard({
  id,
  name,
  age,
  position,
  club,
  league,
  marketValue,
  score,
  explanation,
  styleTags = [],
}: Props) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(`/player/${id}`)}
      className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 hover:border-zinc-600 cursor-pointer transition"
    >
      <div className="flex items-start gap-2 mb-2">
        <span className="text-xs bg-zinc-700 text-zinc-300 rounded px-1.5 py-0.5 font-mono shrink-0">
          {position}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm truncate">{name}</p>
          <p className="text-zinc-500 text-xs">
            {age}y · {club} · {league}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-emerald-400 font-mono text-sm">
            €{(marketValue / 1000).toFixed(0)}M
          </p>
          {score !== undefined && (
            <p className="text-violet-400 text-xs font-mono">
              {Math.round(score * 100)}% match
            </p>
          )}
        </div>
      </div>
      {explanation && (
        <p className="text-zinc-400 text-xs mt-1 leading-relaxed">{explanation}</p>
      )}
      {styleTags.length > 0 && (
        <div className="flex gap-1 mt-2 flex-wrap">
          {styleTags.slice(0, 3).map((t) => (
            <span
              key={t}
              className="text-xs bg-zinc-800 text-zinc-500 rounded px-2 py-0.5"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
