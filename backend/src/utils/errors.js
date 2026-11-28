export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) =>
  new AppError(422, "VALIDATION_ERROR", message, details);

export const unauthenticated = (message = "Authentication required") =>
  new AppError(401, "UNAUTHENTICATED", message);

export const forbidden = (message = "Not allowed") => new AppError(403, "FORBIDDEN", message);

export const notFound = (what = "Resource") => new AppError(404, "NOT_FOUND", `${what} not found`);

export const conflict = (message) => new AppError(409, "CONFLICT", message);

export const rateLimited = (message = "Too many requests") =>
  new AppError(429, "RATE_LIMITED", message);
