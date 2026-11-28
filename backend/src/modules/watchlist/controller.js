import { unauthenticated } from "../../utils/errors.js";
import { movieIdParamSchema, watchlistQuerySchema } from "./schema.js";
import * as service from "./service.js";

function requireUserId(req) {
  if (!req.userId) throw unauthenticated();
  return req.userId;
}

export async function list(req, res) {
  const userId = requireUserId(req);
  const query = watchlistQuerySchema.parse(req.query);
  const { items, meta } = await service.listWatchlist(userId, query);
  res.status(200).json({ data: items, meta });
}

export async function add(req, res) {
  const userId = requireUserId(req);
  const { created } = await service.addToWatchlist(userId, req.body.movieId);
  res.status(created ? 201 : 200).json({
    data: { movieId: req.body.movieId, created },
  });
}

export async function remove(req, res) {
  const userId = requireUserId(req);
  const { movieId } = movieIdParamSchema.parse(req.params);
  await service.removeFromWatchlist(userId, movieId);
  res.status(204).end();
}
