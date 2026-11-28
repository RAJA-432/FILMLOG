import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import * as controller from "./controller.js";
import { addWatchlistSchema } from "./schema.js";

export const watchlistRouter = Router();

watchlistRouter.get("/", requireAuth, controller.list);
watchlistRouter.post("/", requireAuth, validateBody(addWatchlistSchema), controller.add);
watchlistRouter.delete("/:movieId", requireAuth, controller.remove);
