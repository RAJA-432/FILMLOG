import "express-async-errors";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { errorHandler } from "./middleware/error.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { authRouter } from "./modules/auth/router.js";
import { moviesRouter } from "./modules/movies/router.js";
import { logsRouter } from "./modules/logs/router.js";
import { usersRouter } from "./modules/users/router.js";
import { watchlistRouter } from "./modules/watchlist/router.js";
import { followsRouter } from "./modules/follows/router.js";
import { statsRouter } from "./modules/stats/router.js";

export function createApp() {
  const app = express();
  const allowedOrigins = env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  // Only surface failed requests (4xx/5xx) in the console. Successful
  // requests are still handled by pino-http but logged below the child
  // logger's "warn" level, so they stay quiet.
  const httpLogger = logger.child({}, { level: "warn" });
  app.use(
    pinoHttp({
      logger: httpLogger,
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
    }),
  );

  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 300,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { error: { code: "RATE_LIMITED", message: "Too many requests" } },
    }),
  );

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/movies", moviesRouter);
  app.use("/api/v1/logs", logsRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/users", followsRouter);
  app.use("/api/v1/stats", statsRouter);
  app.use("/api/v1/watchlist", watchlistRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
