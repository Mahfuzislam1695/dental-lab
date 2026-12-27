"use client";

import { useLayoutEffect } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  applyTheme,
  isThemePreference,
  setThemePreference,
  THEME_LABELS,
  THEME_PREFERENCES,
  type ThemePreference,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

import { useThemePreference } from "./use-theme";

const ICONS: Record<ThemePreference, typeof Sun> = { system: Monitor, light: Sun, dark: Moon };

/**
 * Keeps the document on the chosen theme. The script in <head> has set it
 * before the first paint; in development React resets the attributes of <html>
 * when it remounts, so it is applied once more before the browser paints.
 */
export function ThemeSync() {
  useLayoutEffect(applyTheme, []);
  return null;
}

interface ThemeMenuProps {
  /** Look of the round button; the default suits the top bar of the app. */
  className?: string;
}

/** The button that opens the choice between the light theme, the dark theme and the device's. */
export function ThemeMenu({ className }: ThemeMenuProps) {
  const preference = useThemePreference();
  const Icon = ICONS[preference];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Theme: ${THEME_LABELS[preference]}`}
        className={cn(
          "flex size-9 items-center justify-center rounded-lg border border-rule bg-surface text-ink-soft transition-colors hover:bg-pale-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid-fg",
          className
        )}
      >
        <Icon aria-hidden className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={(value: unknown) => {
            if (isThemePreference(value)) setThemePreference(value);
          }}
        >
          {THEME_PREFERENCES.map((option) => {
            const OptionIcon = ICONS[option];
            return (
              <DropdownMenuRadioItem key={option} value={option}>
                <OptionIcon aria-hidden className="size-4" />
                {THEME_LABELS[option]}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
