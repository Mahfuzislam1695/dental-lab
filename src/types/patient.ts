export const GENDERS = ["female", "male", "other"] as const;

export type Gender = (typeof GENDERS)[number];

/** A patient of a client lab. Never shown to service labs. */
export interface Patient {
  _id: string;
  /** Human readable sequential number shown in tables. */
  patientNo: number;
  /** `_id` of the client lab the patient belongs to. */
  labId: string;
  firstName: string;
  lastName: string;
  /** `yyyy-MM-dd`, or empty when unknown. */
  dateOfBirth: string;
  gender: Gender | "";
  notes: string;
  createdAt: string;
}
