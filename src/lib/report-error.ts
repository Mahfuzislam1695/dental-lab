import { env } from "@/config/env";

/** What is sent for one error. It never contains form values, patient data or tokens. */
export interface ErrorReport {
  message: string;
  stack?: string;
  /** Where in the app it happened, e.g. `dashboard-boundary` or `window.onerror`. */
  source: string;
  /** Path of the page, without the query string, which can carry one-time tokens. */
  path: string;
  userAgent: string;
  occurredAt: string;
}

const MAX_STACK_LENGTH = 4_000;

/** Turns whatever was thrown into the report that is sent. */
export function toErrorReport(error: unknown, source: string): ErrorReport {
  const isError = error instanceof Error;
  return {
    message: isError ? error.message : String(error),
    stack: isError ? error.stack?.slice(0, MAX_STACK_LENGTH) : undefined,
    source,
    path: typeof window === "undefined" ? "" : window.location.pathname,
    userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
    occurredAt: new Date().toISOString(),
  };
}

/**
 * The single place errors of the running app are reported from. Always logs to
 * the console; when `NEXT_PUBLIC_ERROR_REPORT_URL` is set, the report is also
 * posted there. Reporting must never throw, or it would hide the first error.
 */
export function reportError(error: unknown, source: string): void {
  console.error(`[${source}]`, error);

  const url = env.NEXT_PUBLIC_ERROR_REPORT_URL;
  if (!url || typeof navigator === "undefined") return;

  try {
    const body = JSON.stringify(toErrorReport(error, source));
    // `sendBeacon` survives the page being closed; `fetch` covers browsers that refuse it.
    if (!navigator.sendBeacon?.(url, body)) {
      void fetch(url, { method: "POST", body, keepalive: true }).catch(() => undefined);
    }
  } catch {
    // Nothing more can be done with a failing reporter.
  }
}
