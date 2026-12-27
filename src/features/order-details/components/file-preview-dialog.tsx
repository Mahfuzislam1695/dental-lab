"use client";

import Image from "next/image";

import { ScanViewer } from "@/components/shared/scan-viewer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UpgradeNotice } from "@/features/billing/components/upgrade-notice";
import { useCapability } from "@/features/billing/queries";
import type { ScanFormat } from "@/lib/files";
import { formatFileSize } from "@/lib/format";
import type { OrderFile } from "@/types/order";

/** A file that has been loaded for viewing: a picture by address, or a scan by its bytes. */
export type FilePreview =
  | { kind: "image"; file: OrderFile; url: string }
  | { kind: "scan"; file: OrderFile; data: ArrayBuffer; format: ScanFormat };

interface FilePreviewDialogProps {
  /** The file being viewed; `null` keeps the dialog closed. */
  preview: FilePreview | null;
  onClose: () => void;
}

/** Shows an attached picture at full size, or a 3D scan in the viewer. */
export function FilePreviewDialog({ preview, onClose }: FilePreviewDialogProps) {
  // Downloading a scan is open to every plan; viewing it in 3D is a plan feature.
  const canViewScans = useCapability("scanViewer");

  return (
    <Dialog
      open={preview !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-3xl">
        {preview && (
          <>
            <DialogHeader>
              <DialogTitle className="break-all">{preview.file.name}</DialogTitle>
              <DialogDescription>
                {preview.kind === "scan" ? "3D scan" : "Image"} ·{" "}
                {formatFileSize(preview.file.size)}
              </DialogDescription>
            </DialogHeader>
            {preview.kind === "scan" && !canViewScans ? (
              canViewScans === false && <UpgradeNotice capability="scanViewer" />
            ) : preview.kind === "scan" ? (
              <ScanViewer data={preview.data} format={preview.format} name={preview.file.name} />
            ) : (
              <div className="relative h-[65vh] min-h-64 w-full">
                {/* Addresses of stored files cannot go through the image optimizer. */}
                <Image
                  src={preview.url}
                  alt={preview.file.name}
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
