import { z } from "zod";

export const apiErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    field: z.string().optional(),
  }),
});

export const healthDataSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
  version: z.string(),
  timestamp: z.iso.datetime(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;
export type HealthData = z.infer<typeof healthDataSchema>;

export type ApiSuccess<T> = { ok: true; data: T };

export function apiSuccess<T>(data: T): ApiSuccess<T> {
  return { ok: true, data };
}

export function apiError(code: string, message: string, field?: string): ApiError {
  return {
    ok: false,
    error: field === undefined ? { code, message } : { code, message, field },
  };
}
