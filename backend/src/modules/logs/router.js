import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import * as controller from "./controller.js";
import { createLogSchema, updateLogSchema } from "./schema.js";

export const logsRouter = Router();

// `/me` must be registered before `/:id` so it is not captured as an id.
logsRouter.get("/me", requireAuth, controller.mine);
logsRouter.post("/", requireAuth, validateBody(createLogSchema), controller.create);
logsRouter.get("/:id", optionalAuth, controller.getOne);
logsRouter.patch("/:id", requireAuth, validateBody(updateLogSchema), controller.update);
logsRouter.delete("/:id", requireAuth, controller.remove);
