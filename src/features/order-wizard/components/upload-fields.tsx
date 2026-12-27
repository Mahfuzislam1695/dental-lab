"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";

import { errorId, fieldA11y } from "@/components/shared/form-field";
import { IconHeading } from "@/components/shared/icon-heading";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/features/auth/session-context";
import { FILE_KIND_LABELS } from "@/features/orders/labels";
import { useSpecificationsQuery } from "@/features/specifications/queries";
import { ACCEPTED_FILE_HINT, describeFileError, storeFile } from "@/lib/files";
import { formatFileSize } from "@/lib/format";
import { getLabId } from "@/lib/roles";
import type { FileKind } from "@/types/order";

import type { OrderFormValues } from "../schemas";
import { useOrderWizardStore } from "../store";
import { FilePicker } from "./file-picker";

/** Prescription upload, comments, lab specification, and scans or other attachments. */
export function UploadFields() {
  const user = useCurrentUser();
  const { data: specifications = [] } = useSpecificationsQuery(getLabId(user));
  const files = useOrderWizardStore((state) => state.files);
  const addFiles = useOrderWizardStore((state) => state.addFiles);
  const removeFile = useOrderWizardStore((state) => state.removeFile);
  const [storing, setStoring] = useState(false);
  const {
    register,
    formState: { errors },
  } = useFormContext<OrderFormValues>();
  const commentsError = errors.prescriptionComments?.message;

  /** Stores the chosen files; `kind` is left out where the file type decides it. */
  const attachFiles = async (chosen: File[], kind?: FileKind) => {
    if (chosen.length === 0) return;
    setStoring(true);
    // One rejected file must not keep the others from being attached.
    const results = await Promise.allSettled(chosen.map((file) => storeFile(file, kind)));
    setStoring(false);

    addFiles(results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])));
    const failure = results.find((result) => result.status === "rejected");
    if (failure) toast.error(describeFileError(failure.reason));
  };

  return (
    <div className="mt-6 grid gap-8 text-left md:grid-cols-2">
      <section>
        <IconHeading>Upload prescription</IconHeading>
        <p className="my-4 text-label">{ACCEPTED_FILE_HINT}</p>
        <FilePicker
          label="Choose File"
          onSelect={(chosen) => void attachFiles(chosen, "prescription")}
        />

        <div className="mt-4">
          <label htmlFor="prescriptionComments" className="mb-1 block text-sm text-strong/60">
            Others/Comments/Notes
          </label>
          <Textarea
            rows={2}
            {...fieldA11y("prescriptionComments", commentsError)}
            {...register("prescriptionComments")}
          />
          {commentsError && (
            <p
              id={errorId("prescriptionComments")}
              role="alert"
              className="mt-0.5 text-xs text-destructive"
            >
              {commentsError}
            </p>
          )}
        </div>

        <div className="mt-4">
          <label htmlFor="labSpecificationId" className="mb-1 block text-sm text-strong/60">
            Lab Specification
          </label>
          <NativeSelect
            id="labSpecificationId"
            className="w-full"
            {...register("labSpecificationId")}
          >
            <NativeSelectOption value="" />
            {specifications.map((specification) => (
              <NativeSelectOption key={specification._id} value={specification._id}>
                {specification.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </section>

      <section>
        <IconHeading>Scans and other files</IconHeading>
        <p className="my-4 text-label">
          3D scans (STL, PLY, OBJ), photos and documents (optional). {ACCEPTED_FILE_HINT}.
        </p>
        <FilePicker
          label="Add files"
          variant="pale"
          multiple
          onSelect={(chosen) => void attachFiles(chosen)}
        />
        {storing && (
          <p role="status" className="mt-2 flex items-center gap-2 text-sm text-detail-label">
            <Spinner className="size-4" />
            Storing files
          </p>
        )}
        {files.length > 0 && (
          <ul aria-label="Attached files" className="mt-3 flex flex-col gap-2">
            {files.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-file-row p-2 text-sm"
              >
                <span className="min-w-0">
                  <span className="block break-all">{file.name}</span>
                  <span className="text-xs text-detail-label">
                    {FILE_KIND_LABELS[file.kind]} · {formatFileSize(file.size)}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => removeFile(file.id)}
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-strong/55 transition-colors hover:bg-strong/5 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
