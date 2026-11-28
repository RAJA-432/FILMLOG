import { unauthenticated } from "../../utils/errors.js";
import { usernameParamSchema } from "./schema.js";
import * as service from "./service.js";

function requireUserId(req) {
  if (!req.userId) throw unauthenticated();
  return req.userId;
}

export async function profile(req, res) {
  const { username } = usernameParamSchema.parse(req.params);
  const profile = await service.getProfile(username, req.userId);
  res.status(200).json({ data: profile });
}

export async function updateMe(req, res) {
  const userId = requireUserId(req);
  const user = await service.updateMe(userId, req.body);
  res.status(200).json({ data: { user } });
}

export async function setFavorites(req, res) {
  const userId = requireUserId(req);
  const favorites = await service.replaceFavorites(userId, req.body.movieIds);
  res.status(200).json({ data: favorites });
}
