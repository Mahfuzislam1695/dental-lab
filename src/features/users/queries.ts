"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import {
  changePassword,
  createEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
  updateProfile,
} from "./api";
import type { UpdateEmployeeInput } from "./schemas";

export function useEmployeesQuery(adminId: string) {
  return useQuery({ queryKey: queryKeys.employees(adminId), queryFn: listEmployees });
}

export function useEmployeeQuery(id: string) {
  return useQuery({ queryKey: queryKeys.user(id), queryFn: () => getEmployee(id) });
}

export function useCreateEmployeeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEmployee,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUpdateEmployeeMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateEmployeeInput) => updateEmployee(id, input),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.user(id), user);
      return queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.profile, user);
      return queryClient.invalidateQueries({ queryKey: queryKeys.labs });
    },
  });
}

/** The returned user no longer has `mustChangePassword` set, which releases the password gate. */
export function useChangePasswordMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changePassword,
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.profile, user);
    },
  });
}
