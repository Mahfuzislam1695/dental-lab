import { ARCH_CODES, ARCH_LABELS, type Arch } from "@/lib/teeth";
import { cn } from "@/lib/utils";

interface ArchPickerProps {
  /** Arch codes picked for the service being added. */
  selected: readonly number[];
  /** Arches that already have a service; shown as picked and not clickable. */
  locked: readonly number[];
  onToggle: (archCode: number) => void;
}

const ARCHES: readonly Arch[] = ["upper", "lower"];

/** Upper and lower arch as toggle buttons, for products ordered per arch. */
export function ArchPicker({ selected, locked, onToggle }: ArchPickerProps) {
  return (
    <div
      role="group"
      aria-label="Arches"
      className="grid gap-2 rounded border border-service-border bg-service p-3"
    >
      {ARCHES.map((arch) => {
        const code = ARCH_CODES[arch];
        const isLocked = locked.includes(code);
        const isPicked = isLocked || selected.includes(code);
        return (
          <button
            key={arch}
            type="button"
            aria-pressed={isPicked}
            disabled={isLocked}
            onClick={() => onToggle(code)}
            className={cn(
              "rounded border border-tooth-border px-4 py-3 text-center font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
              isPicked ? "bg-brand text-white" : "bg-tooth text-strong hover:bg-brand/15"
            )}
          >
            {ARCH_LABELS[arch]}
          </button>
        );
      })}
    </div>
  );
}
