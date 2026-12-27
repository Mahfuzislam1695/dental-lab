"use client";

import { useState } from "react";
import { CloudUpload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ACCEPTED_FILE_TYPES, describeFileError, storeFile } from "@/lib/files";
import type { OrderFile } from "@/types/order";

import { useSendMessageMutation } from "../queries";

/** Writes a comment on an order, optionally with one attached file. */
export function MessageBox({ orderId }: { orderId: number }) {
  const [message, setMessage] = useState("");
  const [attachment, setAttachment] = useState<OrderFile>();
  const sendMessage = useSendMessageMutation(orderId);
  const { isPending } = sendMessage;

  const attach = async (file: File | undefined) => {
    if (!file) return;
    try {
      setAttachment(await storeFile(file));
    } catch (error) {
      toast.error(describeFileError(error));
    }
  };

  const send = () => {
    sendMessage.mutate(
      { message, messageFile: attachment },
      {
        onSuccess: () => {
          toast.success("Message sent");
          setMessage("");
          setAttachment(undefined);
        },
        onError: () => toast.error("Couldn't send message"),
      }
    );
  };

  return (
    <form
      className="rounded-lg border-2 border-azure-line text-left"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <textarea
        aria-label="Comment or note"
        rows={2}
        placeholder="Type your comment/note"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        className="block w-full resize-none rounded-md px-3.5 py-4 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary"
      />
      <div className="flex items-center justify-between">
        <label
          title="Upload File"
          className="ml-2 flex size-10 cursor-pointer items-center justify-center rounded-full text-azure-icon transition-colors hover:bg-strong/5 has-focus-visible:outline-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-50"
        >
          <CloudUpload aria-hidden className="size-6" />
          <span className="sr-only">Upload File</span>
          <input
            type="file"
            accept={ACCEPTED_FILE_TYPES}
            disabled={isPending}
            className="sr-only"
            onChange={(event) => {
              void attach(event.target.files?.[0]);
              // Lets the same file be picked again.
              event.target.value = "";
            }}
          />
        </label>
        <Button
          type="submit"
          size="sm"
          disabled={(!message.trim() && !attachment) || isPending}
          className="m-2 uppercase"
        >
          {isPending && <Spinner />}
          Send
        </Button>
      </div>
      {attachment && <p className="px-4 pb-2 text-sm break-all">{attachment.name}</p>}
    </form>
  );
}
