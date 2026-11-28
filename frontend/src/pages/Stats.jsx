import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { stats } from "../api/client.js";
import { errorMessage } from "../api/errorMessage.js";
import Spinner from "../components/Spinner.jsx";
import StarRating from "../components/StarRating.jsx";

function StatCard({ label, value }) {
  return (
    <div className="border rounded p-4 bg-white">
      <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

export default function Stats() {
  const token = localStorage.getItem("accessToken");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    stats
      .me()
      .then((res) => {
        setData(res.data.data);
        setLoading(false);
      })
      .catch((e) => {
        setError(e);
        setLoading(false);
      });
  }, [token]);

  if (!token) {
    return (
      <section className="p-4 max-w-2xl mx-auto text-center">
        <h1 className="text-2xl font-bold mb-4">Statistics</h1>
        <p className="text-gray-600">
          <Link to="/login" className="text-blue-600 hover:underline">
            Log in
          </Link>{" "}
          to see your statistics.
        </p>
      </section>
    );
  }

  if (loading) return <Spinner />;

  if (error) {
    const status = error?.response?.status;
    if (status === 403) {
      return (
        <section className="p-4 max-w-2xl mx-auto text-center">
          <h1 className="text-2xl font-bold mb-4">Statistics</h1>
          <div className="border rounded p-4 text-red-600">Admin access required.</div>
        </section>
      );
    }
    return (
      <section className="p-4 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Statistics</h1>
        <div className="border rounded p-4 text-red-600">{errorMessage(error)}</div>
      </section>
    );
  }

  if (!data) return null;

  // Collapse the 1-10 distribution into five star buckets (1-2, 3-4, ...).
  const starDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (let rating = 1; rating <= 10; rating += 1) {
    const star = Math.ceil(rating / 2);
    starDistribution[star] += data.ratingDistribution[rating] ?? 0;
  }
  const maxCount = Math.max(1, ...Object.values(starDistribution));

  return (
    <section className="p-4 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Statistics</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatCard label="Logs" value={data.totalLogs} />
        <StatCard label="Rated" value={data.ratedLogs} />
        <StatCard
          label="Average"
          value={data.averageRating === null ? "—" : `${(data.averageRating / 2).toFixed(1)}/5`}
        />
        <StatCard label="Watchlist" value={data.watchlistCount} />
        <StatCard label="Favorites" value={data.favoritesCount} />
        <StatCard label="Followers" value={data.followers} />
        <StatCard label="Following" value={data.following} />
      </div>

      <h2 className="text-lg font-semibold mb-2">Star distribution</h2>
      <div className="space-y-1 mb-8">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = starDistribution[star];
          return (
            <div key={star} className="flex items-center gap-2">
              <span className="w-10 text-right text-sm text-gray-600">{star}★</span>
              <div className="flex-1 h-4 rounded bg-gray-200">
                <div
                  className="h-4 rounded bg-yellow-500"
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </div>
              <span className="w-8 text-sm text-gray-500">{count}</span>
            </div>
          );
        })}
      </div>

      <h2 className="text-lg font-semibold mb-2">Top rated</h2>
      {data.topRated.length === 0 ? (
        <p className="text-sm text-gray-500">No ratings yet.</p>
      ) : (
        <ul className="space-y-2">
          {data.topRated.map((row) => (
            <li key={row.movie.id} className="border rounded p-3 bg-white flex justify-between">
              <Link to={`/movies/${row.movie.slug}`} className="font-medium hover:underline">
                {row.movie.title}
              </Link>
              <StarRating value={row.rating} scale={5} size="sm" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
