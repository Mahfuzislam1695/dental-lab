import type { OrderFile } from "./order";
import type { UserRole } from "./user";

export interface Message {
  _id: string;
  /** Human readable order number the message belongs to. */
  orderId: number;
  /** `_id` of the sending user. */
  sender: string;
  /** Role of the sender; drives the label shown in the chat. */
  senderName: UserRole;
  message: string;
  /** Optional attachment sent with the message. */
  messageFile?: OrderFile;
  createdAt: string;
}
