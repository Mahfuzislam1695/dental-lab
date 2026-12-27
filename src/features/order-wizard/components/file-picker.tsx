import { ACCEPTED_FILE_TYPES } from "@/lib/files";
import { cn } from "@/lib/utils";

interface FilePickerProps {
  label: string;
  onSelect: (files: File[]) => void;
  /** The pale variant marks the secondary "add another" picker. */
  variant?: "solid" | "pale";
  multiple?: boolean;
}

/** A button-styled file input for prescriptions and attachments. */
export function FilePicker({
  label,
  onSelect,
  variant = "solid",
  multiple = false,
}: FilePickerProps) {
  return (
    <label
      className={cn(
        "mr-2 inline-block cursor-pointer rounded-lg border border-azure px-3 py-1.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        variant === "solid"
          ? "bg-azure text-white hover:bg-azure-hover"
          : "bg-pale-button text-strong hover:bg-panel-closed"
      )}
    >
      {label}
      <input
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          onSelect(Array.from(event.target.files ?? []));
          // Lets the same file be picked again.
          event.target.value = "";
        }}
      />
    </label>
  );
}
