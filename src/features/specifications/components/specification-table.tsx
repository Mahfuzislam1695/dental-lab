"use client";

import { useMemo, useState } from "react";
import { Eye, Trash2 } from "lucide-react";

import { createColumns, DataTable } from "@/components/shared/data-table";
import { TableActionButton, TableActionLink } from "@/components/shared/table-action";
import type { Specification } from "@/types/specification";

import { DeleteSpecificationDialog } from "./delete-specification-dialog";

const column = createColumns<Specification>();

function buildColumns(onDelete: (specificationId: string) => void) {
  return column.columns([
    column.accessor("title", { header: "Title" }),
    column.accessor("description", { header: "Description" }),
    column.display({
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <div className="flex items-center">
          <TableActionLink label="Details" href={`/lab-specification/${row.original._id}`}>
            <Eye />
          </TableActionLink>
          <TableActionButton label="Delete" onClick={() => onDelete(row.original._id)}>
            <Trash2 />
          </TableActionButton>
        </div>
      ),
    }),
  ]);
}

export function SpecificationTable({ specifications }: { specifications: Specification[] }) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const columns = useMemo(() => buildColumns(setDeleteId), []);

  return (
    <>
      <DataTable
        label="Lab specifications"
        columns={columns}
        data={specifications}
        emptyMessage="No specifications found."
        getRowHref={(specification) => `/lab-specification/${specification._id}`}
      />
      {/* Lives beside the table, not in a row: the row is gone once the list reloads. */}
      <DeleteSpecificationDialog specificationId={deleteId} onClose={() => setDeleteId(null)} />
    </>
  );
}
