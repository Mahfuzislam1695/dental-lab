"use client";

import { RadioFilter, type RadioFilterOption } from "@/components/shared/radio-filter";
import { UnderlineInput } from "@/components/shared/underline-controls";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import {
  isOrderFlag,
  type OrderFlagFilter,
  type OrderSort,
  type OrderStatusFilter,
} from "../filter-orders";
import { OrderSortMenu } from "./order-sort-menu";

const STATUS_OPTIONS: RadioFilterOption<OrderStatusFilter>[] = [
  { value: "all", label: "All" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "PENDING", label: "Pending" },
  { value: "IN PROCESS", label: "In Process" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

interface OrderFiltersProps {
  search: string;
  onSearchChange: (search: string) => void;
  status: OrderStatusFilter;
  onStatusChange: (status: OrderStatusFilter) => void;
  flag: OrderFlagFilter;
  onFlagChange: (flag: OrderFlagFilter) => void;
  sort: OrderSort;
  onSortChange: (sort: OrderSort) => void;
  /** False for service labs: no patient search or sort. */
  showPatient: boolean;
}

export function OrderFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  flag,
  onFlagChange,
  sort,
  onSortChange,
  showPatient,
}: OrderFiltersProps) {
  const placeholder = showPatient ? "Search ID or patient name" : "Search ID";

  return (
    <div className="mb-4 flex items-center justify-between gap-4 max-xl:flex-col max-xl:items-start">
      <UnderlineInput
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        className="w-1/3 text-sm max-xl:w-[95%]"
      />
      <RadioFilter
        legend="Filter by status"
        options={STATUS_OPTIONS}
        value={status}
        onChange={onStatusChange}
        className="mt-2 max-md:grid max-md:grid-cols-2"
      >
        <NativeSelect
          aria-label="Show"
          size="sm"
          value={flag}
          onChange={(event) => {
            if (isOrderFlag(event.target.value)) onFlagChange(event.target.value);
          }}
        >
          <NativeSelectOption value="all">Any priority</NativeSelectOption>
          <NativeSelectOption value="rush">Rush only</NativeSelectOption>
          <NativeSelectOption value="overdue">Overdue only</NativeSelectOption>
        </NativeSelect>
        <OrderSortMenu sort={sort} onSortChange={onSortChange} allowPatientName={showPatient} />
      </RadioFilter>
    </div>
  );
}
