import { listMoviesQuery } from "./schema.js";
import * as service from "./service.js";

export async function list(req, res) {
  const query = listMoviesQuery.parse(req.query);
  const { items, meta } = await service.listMovies(query);
  res.status(200).json({ data: items, meta });
}

export async function detail(req, res) {
  const idOrSlug = String(req.params.idOrSlug ?? "");
  const movie = await service.getMovie(idOrSlug, req.userId);
  res.status(200).json({ data: movie });
}

export async function logs(req, res) {
  const idOrSlug = String(req.params.idOrSlug ?? "");
  const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
  const limitRaw = Number.parseInt(String(req.query.limit ?? "20"), 10) || 20;
  const limit = Math.min(100, Math.max(1, limitRaw));
  const { items, meta } = await service.listMovieLogs(idOrSlug, page, limit, req.userId);
  res.status(200).json({ data: items, meta });
}

export async function create(req, res) {
  const movie = await service.createMovie(req.body);
  res.status(201).json({ data: movie });
}

export async function update(req, res) {
  const idOrSlug = String(req.params.idOrSlug ?? "");
  const movie = await service.updateMovie(idOrSlug, req.body);
  res.status(200).json({ data: movie });
}

export async function remove(req, res) {
  const idOrSlug = String(req.params.idOrSlug ?? "");
  await service.deleteMovie(idOrSlug);
  res.status(204).end();
}
