import { FILE_KIND_LABELS } from "@/features/orders/labels";
import { FILE_KINDS, type OrderFile } from "@/types/order";

import { DetailCard } from "./detail-card";
import { FileRow } from "./file-row";

/** The files uploaded with an order, grouped by what they are. */
export function FileList({ files }: { files: OrderFile[] }) {
  return (
    <DetailCard title="Files">
      {files.length === 0 ? (
        <p className="text-sm text-detail-label">No files were attached.</p>
      ) : (
        FILE_KINDS.map((kind) => {
          const ofKind = files.filter((file) => file.kind === kind);
          if (ofKind.length === 0) return null;
          return (
            <div key={kind} className="mb-3 last:mb-0">
              <h4 className="my-2 font-medium text-detail-label">{FILE_KIND_LABELS[kind]}</h4>
              <ul aria-label={FILE_KIND_LABELS[kind]} className="flex flex-col gap-2">
                {ofKind.map((file) => (
                  <li key={file.id}>
                    <FileRow file={file} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}
    </DetailCard>
  );
}
