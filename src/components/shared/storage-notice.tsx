"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "dental-lab:storage-notice";
const CHANGE_EVENT = "dental-lab:storage-notice-change";

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

function isAcknowledged(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    // Storage is blocked; the notice then stays hidden rather than nagging on every page.
    return true;
  }
}

function acknowledge(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, new Date().toISOString());
  } catch {
    // Nothing to remember it with.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Tells a visitor once what the site stores in the browser. The site sets no
 * tracking cookies, so this informs and does not ask for consent.
 */
export function StorageNotice() {
  // Hidden on the server and until the browser has been asked.
  const acknowledged = useSyncExternalStore(subscribe, isAcknowledged, () => true);

  if (acknowledged) return null;

  return (
    <aside
      aria-label="Cookies and browser storage"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-xl border border-rule bg-surface px-4 py-3 text-sm text-ink shadow-lg print:hidden"
    >
      <p className="min-w-0 flex-1 basis-64">
        This site stores only what it needs to work in your browser, such as your sign-in. It uses
        no advertising or tracking cookies.{" "}
        <Link
          href="/privacy"
          className="font-medium text-brand-solid-fg underline-offset-2 hover:underline"
        >
          Privacy policy
        </Link>
      </p>
      <button
        type="button"
        onClick={acknowledge}
        className="rounded-lg bg-brand-solid px-4 py-2 font-semibold text-white hover:bg-brand"
      >
        OK
      </button>
    </aside>
  );
}
