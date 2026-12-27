"use client";

import { useSyncExternalStore } from "react";

import {
  getAppliedTheme,
  getThemePreference,
  subscribeToTheme,
  type Theme,
  type ThemePreference,
} from "@/lib/theme";

/** The stored choice. "system" on the server and until the browser has been asked. */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore<ThemePreference>(
    subscribeToTheme,
    getThemePreference,
    () => "system"
  );
}

/** The theme that is shown. "light" on the server, which is what it renders. */
export function useAppliedTheme(): Theme {
  return useSyncExternalStore<Theme>(subscribeToTheme, getAppliedTheme, () => "light");
}
