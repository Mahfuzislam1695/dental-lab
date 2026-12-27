"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { downloadBlob, getScanFormat, isImageFile, loadFile } from "@/lib/files";
import type { OrderFile } from "@/types/order";

import type { FilePreview } from "./file-preview-dialog";

/** Pictures and 3D scans open in the app; everything else is download-only. */
export function canPreview(file: OrderFile): boolean {
  return isImageFile(file.name) || getScanFormat(file.name) !== undefined;
}

/** Download and in-app viewing of one attached file. */
export function useFileActions(file: OrderFile) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<FilePreview | null>(null);
  // Address of the picture being shown, released when the preview closes.
  const imageUrl = useRef<string | null>(null);

  const releaseImage = useCallback(() => {
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = null;
  }, []);

  // Leaving the page with a picture open must not leak its address.
  useEffect(() => releaseImage, [releaseImage]);

  const run = async (action: (blob: Blob) => Promise<void> | void, failure: string) => {
    setBusy(true);
    try {
      await action(await loadFile(file));
    } catch (error) {
      console.error(failure, error);
      toast.error(failure);
    } finally {
      setBusy(false);
    }
  };

  const download = () =>
    run((blob) => downloadBlob(blob, file.name), `${file.name} could not be downloaded`);

  const view = () =>
    run(async (blob) => {
      const format = getScanFormat(file.name);
      if (format) {
        setPreview({ kind: "scan", file, data: await blob.arrayBuffer(), format });
        return;
      }
      releaseImage();
      imageUrl.current = URL.createObjectURL(blob);
      setPreview({ kind: "image", file, url: imageUrl.current });
    }, `${file.name} could not be opened`);

  const closePreview = () => {
    setPreview(null);
    releaseImage();
  };

  return { busy, preview, download, view, closePreview };
}
