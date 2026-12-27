import { CircleUserRound } from "lucide-react";

import { getSenderLabel } from "@/lib/roles";
import type { Message } from "@/types/message";

import { FileRow } from "./file-row";

/** One chat entry: which side wrote it, the text, and the attachment if any. */
export function ChatMessage({ message }: { message: Message }) {
  return (
    <li className="mb-4 flex items-center gap-4">
      <CircleUserRound aria-hidden className="size-6 shrink-0 text-azure" />
      <div className="min-w-0 text-sm">
        <p className="font-bold">{getSenderLabel(message.senderName)}</p>
        <p className="wrap-break-word whitespace-pre-wrap">{message.message}</p>
        {message.messageFile && (
          <FileRow
            file={message.messageFile}
            className="mb-2 border border-green-700 bg-transparent text-xs"
          />
        )}
      </div>
    </li>
  );
}
