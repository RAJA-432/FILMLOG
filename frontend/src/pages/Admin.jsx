import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { auth, movies } from "../api/client.js";
import { errorMessage } from "../api/errorMessage.js";
import Spinner from "../components/Spinner.jsx";

const EMPTY_FORM = {
  tmdbId: "",
  title: "",
  releaseYear: "",
  runtime: "",
  overview: "",
  tagline: "",
  posterUrl: "",
  backdropUrl: "",
  genreSlugs: "",
};

function toPayload(form, { includeTmdbId }) {
  const payload = {
    title: form.title.trim(),
    releaseYear: form.releaseYear === "" ? null : Number(form.releaseYear),
    runtime: form.runtime === "" ? null : Number(form.runtime),
    overview: form.overview.trim() || null,
    tagline: form.tagline.trim() || null,
    posterUrl: form.posterUrl.trim() || null,
    backdropUrl: form.backdropUrl.trim() || null,
    genreSlugs: form.genreSlugs
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
  if (includeTmdbId) payload.tmdbId = Number(form.tmdbId);
  return payload;
}

export default function Admin() {
  const token = localStorage.getItem("accessToken");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      setAuthLoading(false);
      setLoading(false);
      return;
    }
    auth
      .me()
      .then((res) => {
        setUser(res.data?.data?.user ?? res.data?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        setUser(null);
        setAuthLoading(false);
      });
  }, [token]);

  const loadMovies = () => {
    setLoading(true);
    movies
      .list({ page: 1, limit: 100, sort: "title" })
      .then((res) => {
        setItems(res.data.data ?? []);
        setLoading(false);
      })
      .catch((e) => {
        setError(errorMessage(e));
        setLoading(false);
      });
  };

  useEffect(() => {
    if (user?.role === "ADMIN") loadMovies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = async (movie) => {
    setError(null);
    try {
      const res = await movies.detail(movie.id);
      const m = res.data?.data ?? res.data;
      setEditingId(m.id);
      setForm({
        tmdbId: String(m.tmdbId ?? ""),
        title: m.title ?? "",
        releaseYear: m.releaseYear ?? "",
        runtime: m.runtime ?? "",
        overview: m.overview ?? "",
        tagline: m.tagline ?? "",
        posterUrl: m.posterUrl ?? "",
        backdropUrl: m.backdropUrl ?? "",
        genreSlugs: (m.genres ?? []).map((g) => g.slug).join(", "),
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (editingId) {
        await movies.update(editingId, toPayload(form, { includeTmdbId: false }));
      } else {
        await movies.create(toPayload(form, { includeTmdbId: true }));
      }
      resetForm();
      loadMovies();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  const remove = async (movie) => {
    if (
      !window.confirm(
        `Delete "${movie.title}"? This also removes its logs, watchlist and list entries.`,
      )
    ) {
      return;
    }
    setError(null);
    try {
      await movies.remove(movie.id);
      if (editingId === movie.id) resetForm();
      loadMovies();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!token) {
    return (
      <section className="p-4 max-w-2xl mx-auto text-center">
        <h1 className="text-2xl font-bold mb-4">Admin</h1>
        <p className="text-gray-600">
          <Link to="/login" className="text-blue-600 hover:underline">
            Log in
          </Link>{" "}
          with an admin account.
        </p>
      </section>
    );
  }

  if (authLoading) return <Spinner />;

  if (!user || user.role !== "ADMIN") {
    return (
      <section className="p-4 max-w-2xl mx-auto text-center">
        <h1 className="text-2xl font-bold mb-4">Admin</h1>
        <div className="border rounded p-4 text-red-600">Admin access required.</div>
      </section>
    );
  }

  return (
    <section className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-1">Admin — Catalog</h1>
      <p className="text-sm text-gray-500 mb-4">Signed in as {user.username}</p>

      {error ? <div className="mb-4 rounded border p-4 text-red-600">{error}</div> : null}

      <form onSubmit={submit} className="mb-8 space-y-3 border rounded p-4 bg-white">
        <h2 className="font-semibold">{editingId ? `Edit movie #${editingId}` : "Add a movie"}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="font-medium">TMDB id {editingId ? "(fixed)" : "*"}</span>
            <input
              type="number"
              value={form.tmdbId}
              onChange={setField("tmdbId")}
              disabled={Boolean(editingId)}
              required={!editingId}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3 disabled:opacity-60"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Title *</span>
            <input
              type="text"
              value={form.title}
              onChange={setField("title")}
              required
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Release year</span>
            <input
              type="number"
              value={form.releaseYear}
              onChange={setField("releaseYear")}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Runtime (min)</span>
            <input
              type="number"
              value={form.runtime}
              onChange={setField("runtime")}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm md:col-span-2">
            <span className="font-medium">Genres (comma-separated slugs)</span>
            <input
              type="text"
              value={form.genreSlugs}
              onChange={setField("genreSlugs")}
              placeholder="action, sci-fi"
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm md:col-span-2">
            <span className="font-medium">Tagline</span>
            <input
              type="text"
              value={form.tagline}
              onChange={setField("tagline")}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm md:col-span-2">
            <span className="font-medium">Overview</span>
            <textarea
              value={form.overview}
              onChange={setField("overview")}
              rows={3}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Poster URL</span>
            <input
              type="url"
              value={form.posterUrl}
              onChange={setField("posterUrl")}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Backdrop URL</span>
            <input
              type="url"
              value={form.backdropUrl}
              onChange={setField("backdropUrl")}
              className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
            />
          </label>
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={busy}
            className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
          >
            {busy ? "Saving…" : editingId ? "Save changes" : "Create movie"}
          </button>
          {editingId ? (
            <button type="button" onClick={resetForm} className="border px-4 py-2 rounded">
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <h2 className="text-lg font-semibold mb-2">Movies ({items.length})</h2>
      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="p-8 text-center text-gray-500">No movies yet.</div>
      ) : (
        <ul className="space-y-2">
          {items.map((movie) => (
            <li
              key={movie.id}
              className="border rounded p-3 bg-white flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-medium">
                  {movie.title} <span className="text-xs text-gray-500">#{movie.id}</span>
                </p>
                <p className="text-xs text-gray-500">
                  {movie.releaseYear ?? "—"} ·{" "}
                  {movie.genres.map((g) => g.name).join(", ") || "no genres"}
                </p>
              </div>
              <div className="flex gap-3 text-sm">
                <button onClick={() => startEdit(movie)} className="text-blue-600 hover:underline">
                  Edit
                </button>
                <button onClick={() => remove(movie)} className="text-red-600 hover:underline">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
