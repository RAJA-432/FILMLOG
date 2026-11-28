import React, { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import Home from "./pages/Home.jsx";
import MovieDetails from "./pages/MovieDetails.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Me from "./pages/Me.jsx";
import Profile from "./pages/Profile.jsx";
import Admin from "./pages/Admin.jsx";
import Stats from "./pages/Stats.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import { auth } from "./api/client.js";

export default function App() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    auth
      .me()
      .then((res) => setUser(res.data?.data?.user ?? res.data?.user ?? null))
      .catch(() => {
        localStorage.removeItem("accessToken");
        setUser(null);
      });
  }, []);

  const logout = async () => {
    try {
      await auth.logout();
    } catch {
      // ignore network errors on logout
    }
    localStorage.removeItem("accessToken");
    setUser(null);
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold">
            FilmLog
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/" className="hover:underline">
              Home
            </Link>
            {user ? (
              <>
                {user.role === "ADMIN" ? (
                  <>
                    <Link to="/stats" className="hover:underline">
                      Stats
                    </Link>
                    <Link to="/admin" className="hover:underline">
                      Admin
                    </Link>
                  </>
                ) : null}
                <Link to="/me" className="hover:underline">
                  Me
                </Link>
                <button onClick={logout} className="text-red-600 hover:underline">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:underline">
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700"
                >
                  Register
                </Link>
              </>
            )}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/movies/:idOrSlug" element={<MovieDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/me" element={<Me />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/users/:username" element={<Profile />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
}
