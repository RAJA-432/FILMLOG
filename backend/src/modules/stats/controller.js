import { unauthenticated } from "../../utils/errors.js";
import * as service from "./service.js";

export async function me(req, res) {
  if (!req.userId) throw unauthenticated();
  const stats = await service.getMyStats(req.userId);
  res.status(200).json({ data: stats });
}
