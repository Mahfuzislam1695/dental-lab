import type { UserRole } from "./user";

export interface Specification {
  _id: string;
  title: string;
  description: string;
  /** `_id` of the client lab the specification belongs to. */
  labId: string;
  /** `_id` of the user who wrote it. */
  userId: string;
  /** Role of the author. */
  userName: UserRole;
  createdAt: string;
}
