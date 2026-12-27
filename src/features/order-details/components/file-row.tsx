"use client";

import { Download, Eye } from "lucide-react";

import { formatFileSize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderFile } from "@/types/order";

import { FilePreviewDialog } from "./file-preview-dialog";
import { canPreview, useFileActions } from "./use-file-actions";

const actionClass =
  "flex size-8 shrink-0 items-center justify-center rounded-full text-azure-icon transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-50";

/** Name of an attached file, with buttons to view (pictures and scans) and download it. */
export function FileRow({ file, className }: { file: OrderFile; className?: string }) {
  const { busy, preview, download, view, closePreview } = useFileActions(file);

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-lg bg-file-row p-2 text-sm",
        className
      )}
    >
      <span className="min-w-0">
        <span className="block break-all">{file.name}</span>
        {file.size > 0 && (
          <span className="text-xs text-detail-label">{formatFileSize(file.size)}</span>
        )}
      </span>
      <span className="flex shrink-0 items-center">
        {canPreview(file) && (
          <button
            type="button"
            title="View"
            aria-label={`View ${file.name}`}
            disabled={busy}
            onClick={() => void view()}
            className={actionClass}
          >
            <Eye aria-hidden className="size-4" />
          </button>
        )}
        <button
          type="button"
          title="Download"
          aria-label={`Download ${file.name}`}
          disabled={busy}
          onClick={() => void download()}
          className={actionClass}
        >
          <Download aria-hidden className="size-4" />
        </button>
      </span>
      <FilePreviewDialog preview={preview} onClose={closePreview} />
    </div>
  );
}
