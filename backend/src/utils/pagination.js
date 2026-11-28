import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function pagination(query) {
  const { page, limit } = querySchema.parse(query ?? {});
  return { page, limit, skip: (page - 1) * limit };
}

export function meta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

export const pageMeta = (p, total) => meta(p.page, p.limit, total);
