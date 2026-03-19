"use client";

import { supabase } from "@/lib/supabase/client";
import { useEffect, useMemo, useState } from "react";

type SourceRow = { id: string; key: string; name: string };
type FeedPostRow = {
  id: string;
  created_at: string;
  source_key: string | null;
  devotion_title: string | null;
  devotion_url: string | null;
  image_url: string | null;
  highlight: string;
  reflection: string;
  profiles: { display_name: string | null; avatar_url: string | null } | null;
  sources: { name: string | null } | null;
};

export default function FeedPage() {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("all");
  const [posts, setPosts] = useState<FeedPostRow[]>([]);
  const [loading, setLoading] = useState(true);

  const sourceKey = useMemo(() => (selectedKey === "all" ? null : selectedKey), [selectedKey]);

  useEffect(() => {
    let cancelled = false;
    async function loadSources() {
      const { data, error } = await supabase
        .from("sources")
        .select("id,key,name")
        .eq("enabled", true)
        .order("name", { ascending: true });
      if (cancelled) return;
      if (error) console.error(error);
      setSources((data ?? []) as SourceRow[]);
    }
    loadSources();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPosts() {
      setLoading(true);
      let q = supabase
        .from("posts")
        .select(
          "id,created_at,source_key,devotion_title,devotion_url,image_url,highlight,reflection,profiles(display_name,avatar_url),sources(name)"
        )
        .order("created_at", { ascending: false })
        .limit(50);
      if (sourceKey) q = q.eq("source_key", sourceKey);
      const { data, error } = await q;
      if (cancelled) return;
      if (error) console.error(error);
      setPosts((data ?? []) as FeedPostRow[]);
      setLoading(false);
    }
    loadPosts();
    return () => {
      cancelled = true;
    };
  }, [sourceKey]);

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-6 pb-24 md:pb-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Community Feed</h1>
        <p className="mt-2 text-sm text-gray-600">
          Browse everyone’s devotion shares. (Likes/comments come next.)
        </p>
      </header>

      <section className="mb-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedKey("all")}
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            selectedKey === "all" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"
          }`}
        >
          All
        </button>
        {sources.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelectedKey(s.key)}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              selectedKey === s.key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"
            }`}
          >
            {s.name}
          </button>
        ))}
      </section>

      <section className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
            Loading…
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
            No posts yet.
          </div>
        ) : (
          posts.map((p) => {
            const author = p.profiles?.display_name ?? "Someone";
            const sourceName = p.sources?.name ?? p.source_key ?? "Source";
            const date = new Date(p.created_at).toLocaleString();
            return (
              <article key={p.id} className="rounded-2xl border border-gray-200 bg-white p-4">
                <header className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{author}</p>
                    <p className="mt-0.5 text-xs text-gray-600">
                      <span className="font-semibold">{sourceName}</span> · {date}
                    </p>
                  </div>
                </header>

                <div className="mt-3">
                  <p className="text-sm font-semibold text-gray-900">
                    {p.devotion_title ?? "Devotion"}
                  </p>
                  {p.devotion_url ? (
                    <a
                      href={p.devotion_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800"
                    >
                      Read article
                    </a>
                  ) : null}
                </div>

                {p.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.image_url}
                    alt="Scripture handwriting"
                    className="mt-3 w-full rounded-xl border border-gray-100 object-cover"
                  />
                ) : null}

                <blockquote className="mt-3 rounded-xl bg-blue-50 p-3 text-sm text-gray-800">
                  “{p.highlight}”
                </blockquote>

                <p className="mt-3 whitespace-pre-wrap text-sm text-gray-800">{p.reflection}</p>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}

