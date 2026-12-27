"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { listAuditLogs } from "./api";

export function useAuditLogsQuery() {
  return useQuery({ queryKey: queryKeys.auditLogs, queryFn: listAuditLogs });
}
