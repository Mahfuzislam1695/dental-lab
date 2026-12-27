import { describe, expect, it } from "vitest";

import { isThemePreference, resolveTheme, THEME_SCRIPT, THEME_STORAGE_KEY } from "./theme";

describe("resolveTheme", () => {
  it("follows the device while nothing was chosen", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("lets an explicit choice win over the device", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("isThemePreference", () => {
  it("accepts the three choices only", () => {
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });
});

describe("THEME_SCRIPT", () => {
  /** Runs the script against a stand-in for the browser and returns the theme it set. */
  function run(stored: string | null, devicePrefersDark: boolean, storageBlocked = false) {
    const attributes: Record<string, string> = {};
    const scope = {
      localStorage: {
        getItem: (key: string) => {
          if (storageBlocked) throw new Error("blocked");
          return key === THEME_STORAGE_KEY ? stored : null;
        },
      },
      matchMedia: () => ({ matches: devicePrefersDark }),
      document: {
        documentElement: {
          setAttribute: (name: string, value: string) => {
            attributes[name] = value;
          },
        },
      },
    };
    new Function("localStorage", "matchMedia", "document", THEME_SCRIPT)(
      scope.localStorage,
      scope.matchMedia,
      scope.document
    );
    return attributes["data-theme"];
  }

  it("agrees with resolveTheme for every choice and device", () => {
    for (const devicePrefersDark of [true, false]) {
      expect(run(null, devicePrefersDark)).toBe(resolveTheme("system", devicePrefersDark));
      expect(run("light", devicePrefersDark)).toBe("light");
      expect(run("dark", devicePrefersDark)).toBe("dark");
    }
  });

  it("treats an unknown stored value as following the device", () => {
    expect(run("sepia", true)).toBe("dark");
    expect(run("sepia", false)).toBe("light");
  });

  it("leaves the page alone when storage is blocked", () => {
    expect(run(null, true, true)).toBeUndefined();
  });
});
