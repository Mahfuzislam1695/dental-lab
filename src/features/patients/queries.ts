"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { createPatient, deletePatient, getPatient, listPatients, updatePatient } from "./api";
import type { PatientInput } from "./schemas";

/** Patients of the signed-in user's lab, or of `labId` for platform staff. */
export function usePatientsQuery(labId?: string) {
  return useQuery({
    queryKey: [...queryKeys.patients, labId ?? "own"],
    queryFn: () => listPatients(labId),
  });
}

export function usePatientQuery(id: string) {
  return useQuery({ queryKey: queryKeys.patient(id), queryFn: () => getPatient(id) });
}

export function useCreatePatientMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPatient,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.patients }),
  });
}

export function useUpdatePatientMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PatientInput) => updatePatient(id, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.patients }),
        queryClient.invalidateQueries({ queryKey: queryKeys.orders }),
      ]),
  });
}

/** The list is read again when it is next shown; the deleted record itself is not refetched. */
export function useDeletePatientMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deletePatient,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.patients, refetchType: "none" }),
  });
}
