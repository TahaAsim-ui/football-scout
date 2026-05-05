import PlayerSearch from "@/components/PlayerSearch";
import ScoutSearch from "@/components/ScoutSearch";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <nav className="border-b border-zinc-800 px-6 py-4 flex items-center gap-6">
        <span className="font-bold text-white tracking-tight">
          Smart<span className="text-emerald-400">Scout</span>
        </span>
        <Link
          href="/compare"
          className="text-sm text-zinc-400 hover:text-white transition"
        >
          Compare
        </Link>
      </nav>

      <div className="max-w-3xl mx-auto px-6 pt-20 pb-16">
        <h1 className="text-3xl font-bold mb-2 tracking-tight">
          Player Recruitment
        </h1>
        <p className="text-zinc-400 text-sm mb-10">
          Search 40+ elite players across Europe&apos;s top leagues. Find
          similar talents, compare profiles, and scout smarter.
        </p>

        <section className="mb-12">
          <label className="text-xs text-zinc-500 uppercase tracking-widest mb-3 block">
            Player Search
          </label>
          <PlayerSearch />
        </section>

        <section>
          <label className="text-xs text-zinc-500 uppercase tracking-widest mb-3 block">
            AI Scout Search
          </label>
          <ScoutSearch />
        </section>
      </div>
    </main>
  );
}
