import { unauthenticated } from "../../utils/errors.js";
import {
  REFRESH_COOKIE,
  clearRefreshCookieOptions,
  refreshCookieOptions,
} from "../../utils/cookies.js";
import * as service from "./service.js";

export async function register(req, res) {
  const result = await service.register(req.body);
  res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions());
  res.status(201).json({
    data: { user: result.user, accessToken: result.accessToken },
  });
}

export async function login(req, res) {
  const result = await service.login(req.body);
  res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions());
  res.status(200).json({
    data: { user: result.user, accessToken: result.accessToken },
  });
}

export async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw unauthenticated("Missing refresh token");
  const tokens = await service.rotateRefreshToken(token);
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions());
  res.status(200).json({ data: { accessToken: tokens.accessToken } });
}

export async function logout(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  await service.logout(token);
  res.clearCookie(REFRESH_COOKIE, clearRefreshCookieOptions());
  res.status(204).end();
}

export async function me(req, res) {
  if (!req.userId) throw unauthenticated();
  const user = await service.getMe(req.userId);
  res.status(200).json({ data: { user } });
}
