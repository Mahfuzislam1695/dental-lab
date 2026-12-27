/** What a person can choose: follow the device, or always light or dark. */
export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

/** What is shown in the end. */
export type Theme = "light" | "dark";

export const THEME_LABELS: Record<ThemePreference, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

/** Where the choice is kept. Nothing is stored while the device setting is followed. */
export const THEME_STORAGE_KEY = "dental-lab:theme";

const CHANGE_EVENT = "dental-lab:theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function isThemePreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.some((preference) => preference === value);
}

/** The theme a preference leads to on a device that does or does not prefer dark. */
export function resolveTheme(preference: ThemePreference, devicePrefersDark: boolean): Theme {
  if (preference === "system") return devicePrefersDark ? "dark" : "light";
  return preference;
}

/**
 * Runs in <head> before the first paint, so a page never shows in the wrong
 * theme first. It is the same logic as `applyTheme`, written out as a string
 * because it has to work before any module has loaded.
 */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});var d=p==="dark"||(p!=="light"&&matchMedia(${JSON.stringify(
  DARK_QUERY
)}).matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`;

/** The stored choice; "system" when nothing was chosen or storage is blocked. */
export function getThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/** Puts the theme of the current choice on the document. */
export function applyTheme(): void {
  const theme = resolveTheme(getThemePreference(), window.matchMedia(DARK_QUERY).matches);
  document.documentElement.setAttribute("data-theme", theme);
}

/** The theme the document shows right now. */
export function getAppliedTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

/** Stores a choice, applies it and tells every component that shows it. */
export function setThemePreference(preference: ThemePreference): void {
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Without storage the choice lasts until the page is reloaded.
    document.documentElement.setAttribute(
      "data-theme",
      resolveTheme(preference, window.matchMedia(DARK_QUERY).matches)
    );
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return;
  }
  applyTheme();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Calls back whenever the theme may have changed: a choice in this tab, a
 * choice in another tab, or the device switching between light and dark.
 * The document is updated before the callback runs.
 */
export function subscribeToTheme(onChange: () => void): () => void {
  const reapply = () => {
    applyTheme();
    onChange();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) reapply();
  };
  const device = window.matchMedia(DARK_QUERY);

  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  device.addEventListener("change", reapply);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    device.removeEventListener("change", reapply);
  };
}
