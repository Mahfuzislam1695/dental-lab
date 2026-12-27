"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/report-error";

/**
 * Last-resort fallback when the root layout itself fails. It replaces the whole
 * document, so it carries its own markup and inline styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportError(error, "global-boundary");
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#ebf1f9",
          color: "#2b3445",
        }}
      >
        <title>Something went wrong | DentalLab</title>
        <main style={{ textAlign: "center", padding: "1.5rem" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Something went wrong</h1>
          <p style={{ marginBottom: "1.5rem" }}>The application could not be loaded.</p>
          <button
            type="button"
            onClick={retry}
            style={{
              padding: "0.75rem 1.5rem",
              border: 0,
              borderRadius: "0.5rem",
              background: "#0b74d7",
              color: "#ffffff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
