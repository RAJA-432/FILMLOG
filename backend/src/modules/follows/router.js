import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import * as controller from "./controller.js";

export const followsRouter = Router();

// Mounted at /api/v1/users. The single-segment `/:username` routes in the
// users router do not capture these two-segment paths, so ordering is safe.
followsRouter.post("/:username/follow", requireAuth, controller.follow);
followsRouter.delete("/:username/follow", requireAuth, controller.unfollow);
followsRouter.get("/:username/followers", optionalAuth, controller.followers);
followsRouter.get("/:username/following", optionalAuth, controller.following);
