import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../api/client.js";
import { errorMessage } from "../api/errorMessage.js";

export default function Me() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    auth
      .me()
      .then((res) => {
        if (!cancelled) {
          setUser(res.data?.data?.user ?? res.data?.user ?? res.data);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(errorMessage(e));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <div className="p-4">Loading…</div>;
  if (error) {
    return (
      <div className="p-4 max-w-2xl mx-auto text-center">
        <h1 className="text-2xl font-bold mb-4">Not logged in</h1>
        <div className="border rounded p-4 text-red-600">
          <p>{error}</p>
        </div>
        <button
          onClick={() => navigate("/login")}
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded"
        >
          Log in
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-4 max-w-2xl mx-auto text-center">
        <h1 className="text-2xl font-bold mb-4">Not logged in</h1>
        <button
          onClick={() => navigate("/login")}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Log in
        </button>
      </div>
    );
  }

  return (
    <section className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Profile</h1>
      <div className="border rounded p-4">
        <p className="font-semibold">{user.username}</p>
        <p>{user.email ?? ""}</p>
        <p>{user.bio ?? ""}</p>
      </div>
    </section>
  );
}
