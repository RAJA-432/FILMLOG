import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { movies } from "../api/client.js";
import Spinner from "../components/Spinner.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StarRating from "../components/StarRating.jsx";

export default function Home() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");

  const load = (search) => {
    setLoading(true);
    setError(null);
    const params = { page: 1, limit: 20 };
    if (search) params.search = search;
    movies
      .list(params)
      .then((res) => {
        setItems(res.data.data ?? []);
        setLoading(false);
      })
      .catch((e) => {
        setError(e);
        setLoading(false);
      });
  };

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length === 1) {
      setError(new Error("Search needs at least 2 characters"));
      return;
    }
    setActiveQuery(q);
    load(q);
  };

  const clear = () => {
    setQuery("");
    setActiveQuery("");
    load("");
  };

  return (
    <section className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Movies</h1>

      <form onSubmit={submit} className="mb-6 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search movies..."
          className="bg-gray-100 border border-gray-300 rounded w-full py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
          Search
        </button>
        {activeQuery ? (
          <button type="button" onClick={clear} className="border px-4 py-2 rounded">
            Clear
          </button>
        ) : null}
      </form>

      {activeQuery ? (
        <p className="mb-4 text-sm text-gray-500">Results for “{activeQuery}”</p>
      ) : null}

      {loading ? (
        <Spinner />
      ) : error ? (
        <div className="border rounded p-4 text-red-600">{String(error)}</div>
      ) : items.length === 0 ? (
        <EmptyState>
          <p>No movies found. Try a different search term.</p>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((movie) => (
            <Link
              key={movie.id}
              to={`/movies/${movie.slug}`}
              className="border rounded p-3 hover:shadow-md transition-shadow block"
            >
              <img
                src={movie.posterUrl || "/images/placeholder.svg"}
                alt={movie.title}
                className="w-full h-40 object-cover rounded mb-2"
              />
              <h3 className="text-sm font-medium">{movie.title}</h3>
              <p className="text-xs text-gray-500">{movie.releaseYear || "N/A"}</p>
              <div className="mt-1">
                <StarRating value={movie.avgRating} count={movie.ratingCount} size="sm" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
