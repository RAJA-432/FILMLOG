import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import * as controller from "./controller.js";
import { favoritesSchema, updateMeSchema } from "./schema.js";

export const usersRouter = Router();

usersRouter.patch("/me", requireAuth, validateBody(updateMeSchema), controller.updateMe);
usersRouter.put(
  "/me/favorites",
  requireAuth,
  validateBody(favoritesSchema),
  controller.setFavorites,
);
usersRouter.get("/:username", optionalAuth, controller.profile);
