/** A prescribing dentist known to a client lab. Never shown to service labs. */
export interface Dentist {
  _id: string;
  /** `_id` of the client lab the dentist works with. */
  labId: string;
  name: string;
  clinicName: string;
  contactNumber: string;
  emailAddress: string;
  licenseNumber: string;
  createdAt: string;
}
