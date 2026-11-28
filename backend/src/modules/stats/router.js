import { Router } from "express";
import { requireAdmin, requireAuth } from "../../middleware/auth.js";
import * as controller from "./controller.js";

export const statsRouter = Router();

statsRouter.get("/me", requireAuth, requireAdmin, controller.me);
