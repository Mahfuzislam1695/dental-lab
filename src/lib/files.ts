import { ApiError } from "@/lib/api-error";
import { getFile, putFile } from "@/lib/mock/file-store";
import type { FileKind, OrderFile } from "@/types/order";

export const MAX_FILE_BYTES = 50 * 1024 * 1024;

const SCAN_EXTENSIONS = ["stl", "ply", "obj"] as const;
const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png"] as const;
const DOCUMENT_EXTENSIONS = ["pdf"] as const;

const ACCEPTED_EXTENSIONS: readonly string[] = [
  ...DOCUMENT_EXTENSIONS,
  ...IMAGE_EXTENSIONS,
  ...SCAN_EXTENSIONS,
];

/** Value for a file input's `accept` attribute. */
export const ACCEPTED_FILE_TYPES = ACCEPTED_EXTENSIONS.map((extension) => `.${extension}`).join(
  ","
);

export const ACCEPTED_FILE_HINT = "PDF, JPG, PNG, STL, PLY or OBJ, up to 50 MB each";

export type ScanFormat = (typeof SCAN_EXTENSIONS)[number];

export function getFileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

/** The 3D format of a scan file, or `undefined` for anything else. */
export function getScanFormat(name: string): ScanFormat | undefined {
  const extension = getFileExtension(name);
  return SCAN_EXTENSIONS.find((format) => format === extension);
}

export function isImageFile(name: string): boolean {
  return (IMAGE_EXTENSIONS as readonly string[]).includes(getFileExtension(name));
}

/** The kind a file gets when the person attaching it did not say. */
export function guessFileKind(name: string): FileKind {
  if (getScanFormat(name)) return "scan";
  if (isImageFile(name)) return "photo";
  return "other";
}

export type FileRejection = "too_large" | "unsupported_type" | "infected";

/**
 * Stands in for the malware scanner of the real backend. It flags the file
 * every scanner is tested with, the EICAR test file, by its name.
 */
function looksInfected(fileName: string): boolean {
  return fileName.toLowerCase().includes("eicar");
}

/** A file can be opened once its scan found nothing. Files from before scanning count as clean. */
export function isFileAvailable(file: Pick<OrderFile, "scan">): boolean {
  return file.scan === undefined || file.scan === "clean";
}

/** Thrown for a file the app does not accept, before anything is stored. */
export class FileRejectedError extends Error {
  readonly reason: FileRejection;

  constructor(fileName: string, reason: FileRejection) {
    super(`${fileName} was rejected: ${reason}`);
    this.name = "FileRejectedError";
    this.reason = reason;
  }
}

/** Stores a chosen file and returns the record orders and messages keep of it. */
export async function storeFile(file: File, kind?: FileKind): Promise<OrderFile> {
  if (!ACCEPTED_EXTENSIONS.includes(getFileExtension(file.name))) {
    throw new FileRejectedError(file.name, "unsupported_type");
  }
  if (file.size > MAX_FILE_BYTES) throw new FileRejectedError(file.name, "too_large");
  if (looksInfected(file.name)) throw new FileRejectedError(file.name, "infected");

  return {
    id: await putFile(file),
    name: file.name,
    size: file.size,
    type: file.type,
    kind: kind ?? guessFileKind(file.name),
    scan: "clean",
  };
}

/** What to tell the person whose file could not be attached. */
export function describeFileError(error: unknown): string {
  if (error instanceof FileRejectedError) {
    if (error.reason === "infected") return "The malware scan rejected this file";
    return error.reason === "too_large"
      ? "Files must be 50 MB or smaller"
      : "Only PDF, JPG, PNG, STL, PLY and OBJ files can be attached";
  }
  if (error instanceof ApiError && error.code === "STORAGE_FULL") {
    return "There is no room left to store this file";
  }
  return "Couldn't read the file";
}

/** The bytes of an attached file. */
export async function loadFile(file: OrderFile): Promise<Blob> {
  if (!isFileAvailable(file)) {
    throw new ApiError("VALIDATION", `${file.name} has not passed the malware scan`);
  }
  if (file.url) {
    const response = await fetch(file.url);
    if (!response.ok) throw new ApiError("NOT_FOUND", `${file.name} could not be downloaded`);
    return response.blob();
  }
  const blob = await getFile(file.id);
  if (!blob) throw new ApiError("NOT_FOUND", `${file.name} is no longer stored`);
  return blob;
}

/** Hands a file to the browser's download manager under the given name. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // The download has started by the time the timer fires; the address is not needed after that.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
