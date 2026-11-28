import { unauthenticated } from "../../utils/errors.js";
import { followListQuerySchema, usernameParamSchema } from "./schema.js";
import * as service from "./service.js";

function requireUserId(req) {
  if (!req.userId) throw unauthenticated();
  return req.userId;
}

export async function follow(req, res) {
  const userId = requireUserId(req);
  const { username } = usernameParamSchema.parse(req.params);
  const result = await service.follow(userId, username);
  res.status(201).json({ data: result });
}

export async function unfollow(req, res) {
  const userId = requireUserId(req);
  const { username } = usernameParamSchema.parse(req.params);
  await service.unfollow(userId, username);
  res.status(204).end();
}

export async function followers(req, res) {
  const { username } = usernameParamSchema.parse(req.params);
  const query = followListQuerySchema.parse(req.query);
  const { items, meta } = await service.listFollowers(username, query);
  res.status(200).json({ data: items, meta });
}

export async function following(req, res) {
  const { username } = usernameParamSchema.parse(req.params);
  const query = followListQuerySchema.parse(req.query);
  const { items, meta } = await service.listFollowing(username, query);
  res.status(200).json({ data: items, meta });
}
