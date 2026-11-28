import pino from "pino";
import { env, isTest } from "./env.js";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isTest ? "silent" : "info"),
  base: { env: env.NODE_ENV },
});
