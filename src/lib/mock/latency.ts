const DEFAULT_LATENCY_MS = 300;

/** Simulates network latency so loading states behave as they would against a server. */
export function latency(ms: number = DEFAULT_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
