const MINUTE_MS = 60_000;

/** Stable idempotency key for a job run within one UTC minute. */
export function minuteRunKey(jobName: string, now: Date): string {
  return `${jobName}:${Math.floor(now.getTime() / MINUTE_MS)}`;
}
