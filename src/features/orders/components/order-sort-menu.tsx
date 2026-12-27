"use client";

import { ArrowUpDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { isOrderSort, type OrderSort } from "../filter-orders";

interface OrderSortMenuProps {
  sort: OrderSort;
  onSortChange: (sort: OrderSort) => void;
  /** Hidden from service labs, who never see patient names. */
  allowPatientName: boolean;
}

export function OrderSortMenu({ sort, onSortChange, allowPatientName }: OrderSortMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Sort orders"
        className="flex items-center justify-center rounded-lg bg-azure px-2 py-1 text-white transition-colors hover:bg-azure-hover"
      >
        <ArrowUpDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup
          value={sort}
          onValueChange={(value: unknown) => {
            if (isOrderSort(value)) onSortChange(value);
          }}
        >
          <DropdownMenuRadioItem value="orderId">Order ID</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="updatedAt">Last update</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dueDate">Due date</DropdownMenuRadioItem>
          {allowPatientName && (
            <DropdownMenuRadioItem value="patientFirstName">Patient name</DropdownMenuRadioItem>
          )}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
