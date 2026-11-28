import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { social, users } from "../api/client.js";
import { errorMessage } from "../api/errorMessage.js";
import Spinner from "../components/Spinner.jsx";

export default function Profile() {
  const { username } = useParams();
  const token = localStorage.getItem("accessToken");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    users
      .profile(username)
      .then((res) => {
        if (!cancelled) {
          setProfile(res.data.data);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  const toggleFollow = async () => {
    if (!profile || busy) return;
    setBusy(true);
    try {
      const res = profile.isFollowing
        ? await social.unfollow(username)
        : await social.follow(username);
      const nowFollowing = !profile.isFollowing;
      setProfile((prev) => ({
        ...prev,
        isFollowing: nowFollowing,
        counts: {
          ...prev.counts,
          followers: prev.counts.followers + (nowFollowing ? 1 : -1),
        },
      }));
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  if (loading) return <Spinner />;

  if (error) {
    return (
      <section className="p-4 max-w-2xl mx-auto text-center">
        <h1 className="text-xl font-bold mb-4">Profile</h1>
        <div className="border rounded p-4 text-red-600">{error}</div>
      </section>
    );
  }

  if (!profile) return null;

  return (
    <section className="p-4 max-w-2xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">{profile.username}</h1>
          {profile.bio ? <p className="text-sm text-gray-600 mt-1">{profile.bio}</p> : null}
          <p className="mt-2 text-sm text-gray-500">
            {profile.counts.logs} logs · {profile.counts.followers} followers ·{" "}
            {profile.counts.following} following
          </p>
        </div>
        {token && !profile.isSelf ? (
          <button
            onClick={toggleFollow}
            disabled={busy}
            className={`px-4 py-2 rounded text-white disabled:opacity-50 ${
              profile.isFollowing ? "bg-gray-500" : "bg-blue-600"
            }`}
          >
            {profile.isFollowing ? "Unfollow" : "Follow"}
          </button>
        ) : null}
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Favorites</h2>
        {profile.favorites.length === 0 ? (
          <p className="text-sm text-gray-500">No favorites yet.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {profile.favorites.map((fav) => (
              <Link
                key={fav.movie.id}
                to={`/movies/${fav.movie.slug}`}
                className="w-28 border rounded p-2 hover:shadow"
              >
                <div className="text-sm font-medium">{fav.movie.title}</div>
                <div className="text-xs text-gray-500">{fav.movie.releaseYear ?? ""}</div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-2">Recent logs</h2>
        {profile.recentLogs.length === 0 ? (
          <p className="text-sm text-gray-500">No logs yet.</p>
        ) : (
          <ul className="space-y-2">
            {profile.recentLogs.map((log) => (
              <li key={log.id} className="border rounded p-3 bg-white">
                <Link to={`/movies/${log.movie.slug}`} className="font-medium hover:underline">
                  {log.movie.title}
                </Link>
                <span className="text-sm text-gray-500">
                  {" "}
                  · {log.watchedOn}
                  {log.rating != null ? ` · ${log.rating}/5` : ""}
                </span>
                {log.reviewText ? <p className="text-sm mt-1">{log.reviewText}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
