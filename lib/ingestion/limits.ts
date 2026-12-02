import { z } from "zod";

const positiveInteger = z.coerce.number().int().positive();

const ingestionLimitsSchema = z.object({
  MAX_UPLOAD_BYTES: positiveInteger,
  MAX_FEC_LINES: positiveInteger,
  MAX_LINE_BYTES: positiveInteger,
  MAX_FIELD_BYTES: positiveInteger,
  MAX_PARSE_DURATION_MS: positiveInteger,
  MAX_CONCURRENT_JOBS_PER_ORG: positiveInteger,
});

export interface IngestionLimits {
  maxUploadBytes: number;
  maxFecLines: number;
  maxLineBytes: number;
  maxFieldBytes: number;
  maxParseDurationMs: number;
  maxConcurrentJobsPerOrg: number;
}

/** Limites d'une ingestion de session lorsque l'environnement ne les configure pas. */
export const SESSION_FEC_LIMITS: IngestionLimits = {
  maxUploadBytes: 16 * 1024 * 1024,
  // Admission is capped at 25 MiB; the line ceiling must not reject an ordinary 50k+ FEC.
  maxFecLines: 2_000_000,
  maxLineBytes: 256 * 1024,
  maxFieldBytes: 64 * 1024,
  maxParseDurationMs: 60_000,
  maxConcurrentJobsPerOrg: 2,
};

/** Limites configurées, sinon celles d'une ingestion de session. */
export function fecLimitsOrSessionDefaults(env: Record<string, string | undefined> = process.env): IngestionLimits {
  try {
    return readIngestionLimits(env);
  } catch {
    return SESSION_FEC_LIMITS;
  }
}

export function readIngestionLimits(
  env: Record<string, string | undefined> = process.env,
): IngestionLimits {
  const parsed = ingestionLimitsSchema.safeParse(env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join(".")).join(",");
    throw new Error(`INGESTION_LIMITS_NOT_CONFIGURED:${missing}`);
  }
  return {
    maxUploadBytes: parsed.data.MAX_UPLOAD_BYTES,
    maxFecLines: parsed.data.MAX_FEC_LINES,
    maxLineBytes: parsed.data.MAX_LINE_BYTES,
    maxFieldBytes: parsed.data.MAX_FIELD_BYTES,
    maxParseDurationMs: parsed.data.MAX_PARSE_DURATION_MS,
    maxConcurrentJobsPerOrg: parsed.data.MAX_CONCURRENT_JOBS_PER_ORG,
  };
}
