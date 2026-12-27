"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import type { OrderStatus } from "@/types/order";

import type { StatusOption } from "../status/order-status";

interface StatusSelectProps {
  options: StatusOption[];
  /** Shown as the starting value when it is one of the options. */
  currentStatus?: OrderStatus;
  pending: boolean;
  onUpdate: (status: OrderStatus) => void;
}

/** Picks the next status of an order; nothing changes until "Update" is pressed. */
export function StatusSelect({ options, currentStatus, pending, onUpdate }: StatusSelectProps) {
  const [choice, setChoice] = useState<OrderStatus>();
  const shown = choice ?? options.find((option) => option.value === currentStatus)?.value;

  return (
    <div className="flex items-center justify-center gap-4">
      <NativeSelect
        aria-label="Select Status"
        className="min-w-32"
        size="default"
        value={shown ?? ""}
        disabled={pending}
        onChange={(event) =>
          setChoice(options.find((option) => option.value === event.target.value)?.value)
        }
      >
        <NativeSelectOption value="" disabled>
          Select Status
        </NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <Button
        className="uppercase"
        disabled={!choice || pending}
        onClick={() => choice && onUpdate(choice)}
      >
        {pending && <Spinner />}
        Update
      </Button>
    </div>
  );
}
