"use client";

import type { AccountStatus } from "@/types/user";

import { RadioFilter, type RadioFilterOption } from "./radio-filter";
import { UnderlineInput } from "./underline-controls";

export type AccountStatusFilter = "all" | AccountStatus;

const FILTERS: RadioFilterOption<AccountStatusFilter>[] = [
  { value: "all", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

interface ListToolbarProps {
  searchPlaceholder: string;
  search: string;
  onSearchChange: (value: string) => void;
  status: AccountStatusFilter;
  onStatusChange: (value: AccountStatusFilter) => void;
}

/** Search box plus All / Active / Inactive filter above the user and lab tables. */
export function ListToolbar({
  searchPlaceholder,
  search,
  onSearchChange,
  status,
  onStatusChange,
}: ListToolbarProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 max-lg:flex-col max-lg:items-start">
      <UnderlineInput
        type="search"
        aria-label={searchPlaceholder}
        placeholder={searchPlaceholder}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        className="w-64 text-sm"
      />
      <RadioFilter
        legend="Filter by status"
        options={FILTERS}
        value={status}
        onChange={onStatusChange}
      />
    </div>
  );
}

/** Applies the toolbar's search and status filter to a list of accounts. */
export function filterAccounts<
  TAccount extends { firstName: string; userId: number; status: AccountStatus },
>(accounts: TAccount[], search: string, status: AccountStatusFilter): TAccount[] {
  const term = search.trim().toLowerCase();
  return accounts.filter(
    (account) =>
      (status === "all" || account.status === status) &&
      (account.firstName.toLowerCase().includes(term) || String(account.userId).includes(term))
  );
}
