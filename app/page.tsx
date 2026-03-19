"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useEffect, useMemo, useState } from "react";
import { getLocalDayKey } from "@/lib/dayKey";

type SourceRow = {
  id: string;
  key: string;
  name: string;
  today_title: string | null;
  today_url: string | null;
};

export default function HomePage() {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const dayKey = useMemo(() => getLocalDayKey(), []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const [{ data: sourcesData, error: sourcesError }, { count, error: countError }] =
        await Promise.all([
          supabase
            .from("sources")
            .select("id,key,name,today_title,today_url")
            .eq("enabled", true)
            .order("name", { ascending: true }),
          supabase.from("posts").select("id", { count: "exact", head: true }).eq("day_key", dayKey),
        ]);

      if (cancelled) return;
      if (sourcesError) console.error(sourcesError);
      if (countError) console.error(countError);

      setSources((sourcesData ?? []) as SourceRow[]);
      setTodayCount(count ?? 0);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [dayKey]);

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-6 pb-24 md:pb-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Today’s Devotions</h1>
        <p className="mt-2 text-sm text-gray-600">
          Choose a source, read on the original site, then share your highlight + reflection.
        </p>
      </header>

      <section className="mb-4 flex items-center justify-between gap-4">
        <Link
          href="/share"
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          + Share today’s devotion
        </Link>
        <p className="text-sm text-gray-700">
          <span className="font-semibold">🔥 Today:</span>{" "}
          {todayCount === null ? "…" : `${todayCount} shared`}
        </p>
      </section>

      <section className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
            Loading…
          </div>
        ) : sources.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
            No devotion sources yet. Add rows to the `sources` table in Supabase.
          </div>
        ) : (
          sources.map((s) => (
            <div key={s.id} className="rounded-2xl border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{s.name}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-700">
                    {s.today_title ?? "Set today’s title in Supabase"}
                  </p>
                </div>
                {s.today_url ? (
                  <a
                    href={s.today_url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800"
                  >
                    Read
                  </a>
                ) : (
                  <span className="shrink-0 rounded-xl bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-500">
                    No link
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </main>
  );
}