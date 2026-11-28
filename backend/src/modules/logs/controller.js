import { unauthenticated } from "../../utils/errors.js";
import { diaryQuerySchema, logIdParamSchema } from "./schema.js";
import * as service from "./service.js";

function requireUserId(req) {
  if (!req.userId) throw unauthenticated();
  return req.userId;
}

export async function create(req, res) {
  const userId = requireUserId(req);
  const log = await service.createLog(userId, req.body);
  res.status(201).json({ data: log });
}

export async function update(req, res) {
  const userId = requireUserId(req);
  const { id } = logIdParamSchema.parse(req.params);
  const log = await service.updateLog(userId, id, req.body);
  res.status(200).json({ data: log });
}

export async function remove(req, res) {
  const userId = requireUserId(req);
  const { id } = logIdParamSchema.parse(req.params);
  await service.deleteLog(userId, id);
  res.status(204).end();
}

export async function getOne(req, res) {
  const { id } = logIdParamSchema.parse(req.params);
  const log = await service.getLog(id, req.userId);
  res.status(200).json({ data: log });
}

export async function mine(req, res) {
  const userId = requireUserId(req);
  const query = diaryQuerySchema.parse(req.query);
  const { items, meta } = await service.listMyLogs(userId, query);
  res.status(200).json({ data: items, meta });
}
