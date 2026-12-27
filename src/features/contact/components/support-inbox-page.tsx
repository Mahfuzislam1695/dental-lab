"use client";

import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { PageCard } from "@/components/shared/page-card";
import { PageHeading } from "@/components/shared/page-heading";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/states";
import { formatDateTime } from "@/lib/format";

import { useContactMessagesQuery, useDeleteContactMessageMutation } from "../queries";

/** "Support Inbox": what visitors and labs sent through the public contact form. */
export function SupportInboxPage() {
  const { data: messages, isPending, isError } = useContactMessagesQuery();
  const deleteMessage = useDeleteContactMessageMutation();

  return (
    <PageCard>
      <PageHeading title="Support inbox" />
      <p className="mb-4 text-left text-sm text-label">
        Messages from the public contact form, newest first. Answer by email; delete a message once
        it is dealt with.
      </p>
      {isPending ? (
        <LoadingState label="Loading messages" />
      ) : isError ? (
        <ErrorState />
      ) : messages.length === 0 ? (
        <EmptyState
          title="No messages"
          description="Nobody has written through the contact form."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {messages.map((message) => (
            <li key={message._id}>
              <article className="rounded-xl border border-rule bg-tile p-4 text-left">
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-semibold wrap-anywhere text-ink">{message.subject}</h2>
                    <p className="text-sm text-label">
                      {message.name} ·{" "}
                      <a
                        href={`mailto:${message.emailAddress}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                        className="text-brand-solid-fg underline-offset-2 hover:underline"
                      >
                        {message.emailAddress}
                      </a>{" "}
                      ·{" "}
                      <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete the message "${message.subject}"`}
                    disabled={deleteMessage.isPending}
                    onClick={() =>
                      deleteMessage.mutate(message._id, {
                        onSuccess: () => toast.success("Message deleted"),
                        onError: () => toast.error("Couldn't delete the message"),
                      })
                    }
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-destructive hover:bg-destructive/10 disabled:opacity-50"
                  >
                    <Trash2 aria-hidden className="size-4.5" />
                  </button>
                </header>
                <p className="mt-3 text-sm wrap-anywhere whitespace-pre-wrap text-ink-soft">
                  {message.message}
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </PageCard>
  );
}
