import { ALL_TEETH } from "@/lib/constants/teeth";
import type { ToothNumbering } from "@/types/user";

/**
 * Orders identify what a service is for with an ISO 3950 code: a two digit FDI
 * tooth number (11 to 48), or one of the standard's codes for a whole arch.
 */
export const ARCH_CODES = { upper: 1, lower: 2 } as const;

export type Arch = keyof typeof ARCH_CODES;

export const ARCH_LABELS: Record<Arch, string> = {
  upper: "Upper arch",
  lower: "Lower arch",
};

export function isArchCode(code: number): boolean {
  return code === ARCH_CODES.upper || code === ARCH_CODES.lower;
}

export function isToothCode(code: number): boolean {
  return ALL_TEETH.includes(code);
}

/** The arch a code belongs to: FDI quadrants 1 and 2 are the upper jaw. */
export function getArch(code: number): Arch {
  if (isArchCode(code)) return code === ARCH_CODES.upper ? "upper" : "lower";
  return Math.floor(code / 10) <= 2 ? "upper" : "lower";
}

/** FDI → Universal (1 to 32, from the upper right third molar clockwise). */
export function toUniversal(fdi: number): number {
  const quadrant = Math.floor(fdi / 10);
  const position = fdi % 10;
  switch (quadrant) {
    case 1:
      return 9 - position;
    case 2:
      return 8 + position;
    case 3:
      return 25 - position;
    default:
      return 24 + position;
  }
}

const PALMER_QUADRANTS: Record<number, string> = { 1: "UR", 2: "UL", 3: "LL", 4: "LR" };

/** FDI → Palmer, written as quadrant and position, e.g. `UR6`. */
export function toPalmer(fdi: number): string {
  return `${PALMER_QUADRANTS[Math.floor(fdi / 10)]}${fdi % 10}`;
}

/** A tooth number in the chosen system, or the name of the arch. */
export function formatTooth(code: number, system: ToothNumbering): string {
  if (isArchCode(code)) return ARCH_LABELS[getArch(code)];
  if (system === "universal") return String(toUniversal(code));
  if (system === "palmer") return toPalmer(code);
  return String(code);
}

/** `Tooth 16` or `Upper arch`: how a service's target reads in a sentence. */
export function formatToothLabel(code: number, system: ToothNumbering): string {
  return isArchCode(code) ? formatTooth(code, system) : `Tooth ${formatTooth(code, system)}`;
}

export const TOOTH_NUMBERING_LABELS: Record<ToothNumbering, string> = {
  fdi: "FDI (11 to 48)",
  universal: "Universal (1 to 32)",
  palmer: "Palmer (UR1 to LR8)",
};
