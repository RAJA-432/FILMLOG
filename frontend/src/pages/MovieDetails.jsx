import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { logs, movies } from "../api/client.js";
import { errorMessage } from "../api/errorMessage.js";
import Spinner from "../components/Spinner.jsx";
import StarRating from "../components/StarRating.jsx";

const today = () => new Date().toISOString().slice(0, 10);

export default function MovieDetailsPage() {
  const { idOrSlug } = useParams();
  const token = localStorage.getItem("accessToken");
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [watchedOn, setWatchedOn] = useState(today());
  const [rating, setRating] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [containsSpoilers, setContainsSpoilers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const loadMovie = () => {
    setLoading(true);
    movies
      .detail(String(idOrSlug ?? ""))
      .then((res) => {
        setMovie(res.data?.data ?? res.data);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message || "Movie not found");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadMovie();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idOrSlug]);

  const submitLog = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (containsSpoilers && !reviewText.trim()) {
      setError("Add a review before marking it as containing spoilers.");
      return;
    }

    setSaving(true);
    try {
      await logs.create({
        movieId: movie.id,
        watchedOn,
        rating: rating === "" ? null : Number(rating),
        reviewText: reviewText.trim() || null,
        containsSpoilers,
      });
      setMessage("Log saved.");
      setRating("");
      setReviewText("");
      setContainsSpoilers(false);
      loadMovie();
    } catch (err) {
      setError(errorMessage(err));
    }
    setSaving(false);
  };

  if (loading) return <Spinner />;

  if (error && !movie) {
    return (
      <div className="p-4 max-w-4xl mx-auto text-center">
        <h1 className="text-xl font-bold mb-4">Movie not found</h1>
        <div className="border rounded p-4 text-red-600">
          <p>{String(error)}</p>
        </div>
      </div>
    );
  }

  if (!movie) return null;

  const cast = Array.isArray(movie.cast) ? movie.cast : [];
  const crew = Array.isArray(movie.crew) ? movie.crew : [];
  const genres = Array.isArray(movie.genres) ? movie.genres : [];

  return (
    <section className="p-4 max-w-4xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {movie.backdropUrl ? (
          <img
            src={movie.backdropUrl}
            alt={movie.title}
            className="w-full h-48 object-cover rounded mb-3"
          />
        ) : (
          <div className="w-full h-48 bg-gray-200 rounded mb-3 flex items-center justify-center text-gray-500">
            No backdrop
          </div>
        )}
        <h1 className="text-2xl font-bold mb-2">{movie.title}</h1>
        <div className="flex items-center gap-4 mb-6">
          <StarRating value={movie.avgRating} count={movie.ratingCount} size="lg" />
          <span>{movie.releaseYear}</span>
          <span>{movie.runtime} min</span>
        </div>
        {movie.tagline && <p className="italic text-gray-700 mb-4">{movie.tagline}</p>}
        <div className="mb-6">
          <h3 className="text-sm font-semibold mb-2">Genres</h3>
          <p className="text-sm text-gray-700">{genres.map((g) => g.name).join(", ")}</p>
        </div>
        <div className="mb-6">
          <h3 className="text-sm font-semibold mb-2">Cast</h3>
          <div className="flex flex-wrap gap-4">
            {cast.slice(0, 8).map((c) => (
              <div key={c.id} className="flex flex-col items-center">
                <img
                  src={c.photoUrl || "/images/placeholder.svg"}
                  alt={c.name}
                  className="w-16 h-24 object-cover rounded mb-1"
                />
                <span className="text-xs font-normal">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mb-6">
          <h3 className="text-sm font-semibold mb-2">Crew</h3>
          <div className="flex flex-wrap gap-4">
            {crew.slice(0, 6).map((c) => (
              <div key={c.id} className="flex flex-col items-center">
                <img
                  src={c.photoUrl || "/images/placeholder.svg"}
                  alt={c.name}
                  className="w-12 h-16 object-cover rounded mb-1"
                />
                <span className="text-xs font-normal">{c.name}</span>
              </div>
            ))}
          </div>
        </div>

        {movie.viewer && (
          <div className="bg-gray-100 p-4 rounded mb-6">
            <h3 className="text-sm font-semibold mb-2">Your watch</h3>
            <p className="text-sm">
              {movie.viewer.logCount} log(s)
              {movie.viewer.latestRating === null ? null : (
                <>
                  {" "}
                  · last rating <StarRating value={movie.viewer.latestRating} size="sm" />
                </>
              )}
            </p>
          </div>
        )}

        {token ? (
          <form onSubmit={submitLog} className="border rounded p-4 bg-white space-y-3">
            <h3 className="font-semibold">Log this movie</h3>
            {message ? <p className="text-sm text-green-700">{message}</p> : null}
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="font-medium">Watched on</span>
                <input
                  type="date"
                  value={watchedOn}
                  max={today()}
                  onChange={(e) => setWatchedOn(e.target.value)}
                  className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium">Rating (1–10)</span>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
                >
                  <option value="">No rating</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-sm">
              <span className="font-medium">Review</span>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={3}
                className="mt-1 bg-gray-100 border border-gray-300 rounded w-full py-2 px-3"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={containsSpoilers}
                onChange={(e) => setContainsSpoilers(e.target.checked)}
              />
              Contains spoilers
            </label>
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save log"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-500">Log in to rate and review this movie.</p>
        )}
      </div>
    </section>
  );
}
