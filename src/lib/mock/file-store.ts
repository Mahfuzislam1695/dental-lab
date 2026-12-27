import { ApiError } from "@/lib/api-error";
import { createId } from "@/lib/mock/id";

/**
 * Uploaded files, kept in IndexedDB because scans are far larger than what
 * localStorage holds. Stands in for the object storage of the real backend.
 */
const DB_NAME = "dental-lab:files";
const STORE_NAME = "files";

function request<TResult>(source: IDBRequest<TResult>): Promise<TResult> {
  return new Promise((resolve, reject) => {
    source.addEventListener("success", () => resolve(source.result));
    source.addEventListener("error", () =>
      reject(source.error ?? new Error("File storage failed"))
    );
  });
}

function open(): Promise<IDBDatabase> {
  const opening = indexedDB.open(DB_NAME, 1);
  opening.addEventListener("upgradeneeded", () => {
    opening.result.createObjectStore(STORE_NAME);
  });
  return request(opening);
}

async function withStore<TResult>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<TResult>
): Promise<TResult> {
  const db = await open();
  try {
    return await request(run(db.transaction(STORE_NAME, mode).objectStore(STORE_NAME)));
  } finally {
    db.close();
  }
}

/** Stores a file and returns the key it can be read back with. */
export async function putFile(blob: Blob): Promise<string> {
  const id = createId();
  try {
    await withStore("readwrite", (store) => store.put(blob, id));
  } catch (error) {
    throw new ApiError(
      "STORAGE_FULL",
      `The file could not be stored: ${error instanceof Error ? error.message : String(error)}`
    );
  }
  return id;
}

export async function getFile(id: string): Promise<Blob | undefined> {
  const stored: unknown = await withStore("readonly", (store) => store.get(id));
  return stored instanceof Blob ? stored : undefined;
}

/** Removes every stored file; used when the demo data is reset. */
export async function clearFiles(): Promise<void> {
  await withStore("readwrite", (store) => store.clear());
}
