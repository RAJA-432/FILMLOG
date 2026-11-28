import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const auth = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  refresh: () => api.post("/auth/refresh"),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
};

// Movies
export const movies = {
  list: (params) => api.get("/movies", { params }),
  search: (params) => api.get("/movies", { params }),
  detail: (idOrSlug) => api.get(`/movies/${idOrSlug}`),
  logs: (idOrSlug, params) => api.get(`/movies/${idOrSlug}/logs`, { params }),
  create: (data) => api.post("/movies", data),
  update: (idOrSlug, data) => api.patch(`/movies/${idOrSlug}`, data),
  remove: (idOrSlug) => api.delete(`/movies/${idOrSlug}`),
};

// Logs
export const logs = {
  create: (data) => api.post("/logs", data),
  update: (id, data) => api.patch(`/logs/${id}`, data),
  remove: (id) => api.delete(`/logs/${id}`),
  get: (id) => api.get(`/logs/${id}`),
  mine: (params) => api.get("/logs/me", { params }),
};

// Users
export const users = {
  profile: (username) => api.get(`/users/${username}`),
  updateMe: (data) => api.patch("/users/me", data),
  setFavorites: (movieIds) => api.put("/users/me/favorites", { movieIds }),
};

// Watchlist
export const watchlist = {
  list: (params) => api.get("/watchlist", { params }),
  add: (movieId) => api.post("/watchlist", { movieId }),
  remove: (movieId) => api.delete(`/watchlist/${movieId}`),
};

// Social: follows
export const social = {
  follow: (username) => api.post(`/users/${username}/follow`),
  unfollow: (username) => api.delete(`/users/${username}/follow`),
  followers: (username, params) => api.get(`/users/${username}/followers`, { params }),
  following: (username, params) => api.get(`/users/${username}/following`, { params }),
};

// Statistics
export const stats = {
  me: () => api.get("/stats/me"),
};

export default api;
