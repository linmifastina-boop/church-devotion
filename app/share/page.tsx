"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { getLocalDayKey } from "@/lib/dayKey";
import { useEffect } from "react";

type SourceRow = {
  id: string;
  key: string;
  name: string;
  today_title: string | null;
  today_url: string | null;
};

export default function SharePage() {
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [form, setForm] = useState({
    sourceId: "",
    sourceKey: "",
    sourceName: "",
    devotionTitle: "",
    devotionUrl: "",
    highlight: "",
    reflection: "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSources() {
      setSourcesLoading(true);
      const { data, error } = await supabase
        .from("sources")
        .select("id,key,name,today_title,today_url")
        .eq("enabled", true)
        .order("name", { ascending: true });
      if (cancelled) return;
      if (error) console.error(error);
      const rows = (data ?? []) as SourceRow[];
      setSources(rows);
      if (rows[0]) {
        setForm((f) => ({
          ...f,
          sourceId: rows[0].id,
          sourceKey: rows[0].key,
          sourceName: rows[0].name,
          devotionTitle: rows[0].today_title ?? "",
          devotionUrl: rows[0].today_url ?? "",
        }));
      }
      setSourcesLoading(false);
    }
    loadSources();
    return () => {
      cancelled = true;
    };
  }, []);

  const ensureProfile = async (userId: string) => {
    const { data: existing, error: selErr } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();
    if (selErr) throw selErr;
    if (existing?.id) return;
    const { data: userResp, error: userErr } = await supabase.auth.getUser();
    if (userErr) throw userErr;
    const displayName =
      (userResp.user?.user_metadata as { full_name?: string; name?: string } | undefined)
        ?.full_name ||
      (userResp.user?.user_metadata as { name?: string } | undefined)?.name ||
      null;
    const avatarUrl =
      (userResp.user?.user_metadata as { avatar_url?: string } | undefined)?.avatar_url || null;
    const { error: insErr } = await supabase
      .from("profiles")
      .insert({ id: userId, display_name: displayName, avatar_url: avatarUrl });
    if (insErr) throw insErr;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      alert("Please sign in first.");
      return;
    }
    setLoading(true);
    try {
      await ensureProfile(auth.user.id);

      let imageUrl: string | null = null;
      if (image) {
        if (image.size > 8 * 1024 * 1024) {
          alert("Image is too large (max 8MB).");
          return;
        }
        if (!image.type.startsWith("image/")) {
          alert("Please upload an image file.");
          return;
        }
        const ext = image.name.split(".").pop() || "jpg";
        const path = `${auth.user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("scripture-photos")
          .upload(path, image, { upsert: false, contentType: image.type });
        if (upErr) throw upErr;

        const { data: pub } = supabase.storage.from("scripture-photos").getPublicUrl(path);
        imageUrl = pub.publicUrl;
      }

      const dayKey = getLocalDayKey();
      const { error: insErr } = await supabase.from("posts").insert({
        user_id: auth.user.id,
        source_id: form.sourceId || null,
        source_key: form.sourceKey || null,
        devotion_title: form.devotionTitle || null,
        devotion_url: form.devotionUrl || null,
        highlight: form.highlight,
        reflection: form.reflection,
        image_url: imageUrl,
        day_key: dayKey,
      });
      if (insErr) throw insErr;

      window.location.href = "/feed";
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-md px-5 py-6 pb-24 md:pb-6">
      <h1 className="text-2xl font-bold mb-6">Share today’s devotion</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium">Source</label>
          <select
            className="w-full p-2 border border-gray-200 rounded-lg bg-white"
            value={form.sourceId}
            disabled={sourcesLoading || sources.length === 0}
            onChange={(e) => {
              const id = e.target.value;
              const src = sources.find((s) => s.id === id);
              if (!src) return;
              setForm((f) => ({
                ...f,
                sourceId: src.id,
                sourceKey: src.key,
                sourceName: src.name,
                devotionTitle: src.today_title ?? "",
                devotionUrl: src.today_url ?? "",
              }));
            }}
          >
            {sources.length === 0 ? (
              <option value="">No sources</option>
            ) : (
              sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))
            )}
          </select>
        </div>
        <input
          type="text"
          placeholder="Today title"
          className="w-full p-2 border border-gray-200 rounded-lg bg-white"
          value={form.devotionTitle}
          onChange={(e) => setForm({ ...form, devotionTitle: e.target.value })}
        />
        <input
          type="url"
          placeholder="Article link (optional)"
          className="w-full p-2 border border-gray-200 rounded-lg bg-white"
          value={form.devotionUrl}
          onChange={(e) => setForm({ ...form, devotionUrl: e.target.value })}
        />
        <input
          type="file"
          accept="image/*"
          className="w-full"
          onChange={(e) => setImage(e.target.files?.[0] || null)}
        />
        <textarea
          placeholder="Most touched verse/sentence"
          required
          className="w-full p-2 border border-gray-200 rounded-lg bg-white h-20"
          value={form.highlight}
          onChange={(e) => setForm({ ...form, highlight: e.target.value })}
        />
        <textarea
          placeholder="My reflection..."
          required
          className="w-full p-2 border border-gray-200 rounded-lg bg-white h-32"
          value={form.reflection}
          onChange={(e) => setForm({ ...form, reflection: e.target.value })}
        />

        <button
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold disabled:bg-gray-300"
        >
          {loading ? "Publishing..." : "Publish"}
        </button>
      </form>
    </main>
  );
}

