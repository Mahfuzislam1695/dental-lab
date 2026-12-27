import { reportError } from "@/lib/report-error";

/**
 * Runs in the browser before the app becomes interactive: errors that no error
 * boundary catches are reported from here.
 */
window.addEventListener("error", (event) => {
  reportError(event.error ?? event.message, "window.onerror");
});

window.addEventListener("unhandledrejection", (event) => {
  reportError(event.reason, "unhandledrejection");
});
