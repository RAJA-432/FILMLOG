import { Router } from "express";
import { optionalAuth, requireAdmin, requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import * as controller from "./controller.js";
import { createMovieSchema, updateMovieSchema } from "./schema.js";

export const moviesRouter = Router();

moviesRouter.get("/", controller.list);
moviesRouter.get("/:idOrSlug", optionalAuth, controller.detail);
moviesRouter.get("/:idOrSlug/logs", optionalAuth, controller.logs);

// Admin-only catalog management.
moviesRouter.post(
  "/",
  requireAuth,
  requireAdmin,
  validateBody(createMovieSchema),
  controller.create,
);
moviesRouter.patch(
  "/:idOrSlug",
  requireAuth,
  requireAdmin,
  validateBody(updateMovieSchema),
  controller.update,
);
moviesRouter.delete("/:idOrSlug", requireAuth, requireAdmin, controller.remove);
