import { isClientRole, isPlatformRole, isServiceRole } from "@/lib/roles";
import type { Message } from "@/types/message";
import type { OrderStatus } from "@/types/order";
import type { UserRole } from "@/types/user";

export const NO_STATUS_MESSAGE = "You have no available status to change";

export interface StatusOption {
  label: string;
  value: OrderStatus;
}

/** A one-click status change, e.g. a service lab starting an order. */
export interface QuickAction {
  label: "Start" | "Answered";
  status: OrderStatus;
}

export interface StatusTools {
  title: string;
  /** Explains why there is nothing to do. */
  notice?: string;
  quickAction?: QuickAction;
  /** Statuses offered in the select, applied with "Update". Empty hides the select. */
  options: StatusOption[];
  /** The select starts on the order's current status instead of a placeholder. */
  showsCurrentStatus: boolean;
  canCancel: boolean;
}

export interface StatusContext {
  status: OrderStatus;
  /** Chat history of the order, oldest first. */
  messages: Pick<Message, "senderName">[];
  role: UserRole;
}

const ADMIN_OPTIONS: StatusOption[] = [
  { label: "IN PROCESS", value: "IN PROCESS" },
  { label: "PENDING", value: "PENDING" },
  { label: "DELIVERED", value: "DELIVERED" },
  { label: "COMPLETED", value: "COMPLETED" },
];

const PENDING_OPTION: StatusOption = { label: "Pending", value: "PENDING" };
const DELIVERED_OPTION: StatusOption = { label: "Delivered", value: "DELIVERED" };

const CLIENT_REVIEW_OPTIONS: StatusOption[] = [
  { label: "Decline", value: "IN PROCESS" },
  { label: "Accept", value: "COMPLETED" },
];

const ANSWERED: QuickAction = { label: "Answered", status: "IN PROCESS" };

const CANCELLED_TOOLS: StatusTools = {
  title: "Order is cancelled",
  options: [],
  showsCurrentStatus: false,
  canCancel: false,
};

/**
 * Platform staff may move an order to any working status. They may cancel it
 * until it is completed; a completed order has been accepted and paid out.
 */
function getPlatformTools(status: OrderStatus): StatusTools {
  return {
    title: "Admin Lab Tools",
    options: ADMIN_OPTIONS,
    showsCurrentStatus: true,
    canCancel: status !== "COMPLETED",
  };
}

/**
 * Service labs start an order, then hand it over (pending a question, or
 * delivered) once a lab has written in the chat. A pending order goes back in
 * process when the client lab has answered.
 */
function getServiceTools({ status, messages }: Omit<StatusContext, "role">): StatusTools {
  const tools: StatusTools = {
    title: status === "COMPLETED" ? "Order is complete" : "Service Lab Tools",
    options: [],
    showsCurrentStatus: false,
    canCancel: false,
  };
  const lastSender = messages.at(-1)?.senderName;
  const labWroteLast = lastSender !== undefined && !isPlatformRole(lastSender);

  switch (status) {
    case "ASSIGNED":
      return { ...tools, quickAction: { label: "Start", status: "IN PROCESS" } };
    case "IN PROCESS":
      if (messages.length === 0) return { ...tools, notice: NO_STATUS_MESSAGE };
      return { ...tools, options: labWroteLast ? [PENDING_OPTION, DELIVERED_OPTION] : [] };
    case "PENDING":
      return {
        ...tools,
        quickAction: messages.some((message) => isClientRole(message.senderName))
          ? ANSWERED
          : undefined,
        options: labWroteLast ? [DELIVERED_OPTION] : [],
      };
    case "DELIVERED":
      return { ...tools, notice: NO_STATUS_MESSAGE };
    case "COMPLETED":
      return tools;
    case "CANCELLED":
      return CANCELLED_TOOLS;
  }
}

/** Client labs answer a pending question and accept or decline a delivery. */
function getClientTools({ status, messages }: Omit<StatusContext, "role">): StatusTools {
  const tools: StatusTools = {
    title: status === "COMPLETED" ? "Order is complete" : "Client Lab Tools",
    options: [],
    showsCurrentStatus: false,
    canCancel: false,
  };
  const lastSender = messages.at(-1)?.senderName;
  const clientWroteLast = lastSender !== undefined && isClientRole(lastSender);

  switch (status) {
    case "ASSIGNED":
      // Nothing has been made yet, so the client lab can still take the order back.
      return { ...tools, notice: NO_STATUS_MESSAGE, canCancel: true };
    case "IN PROCESS":
      return { ...tools, notice: NO_STATUS_MESSAGE };
    case "PENDING":
      return clientWroteLast
        ? { ...tools, quickAction: ANSWERED }
        : { ...tools, notice: NO_STATUS_MESSAGE };
    case "DELIVERED":
      return { ...tools, options: CLIENT_REVIEW_OPTIONS };
    case "COMPLETED":
      return tools;
    case "CANCELLED":
      return CANCELLED_TOOLS;
  }
}

/** What the signed-in role may do with an order's status right now. */
export function getStatusTools({ status, messages, role }: StatusContext): StatusTools {
  if (status === "CANCELLED") return CANCELLED_TOOLS;
  if (isServiceRole(role)) return getServiceTools({ status, messages });
  if (isClientRole(role)) return getClientTools({ status, messages });
  return getPlatformTools(status);
}

/**
 * The statuses a role may move an order to right now. The data layer rejects
 * every other change, so the rules hold even when the UI is bypassed.
 */
export function getAllowedStatuses(context: StatusContext): OrderStatus[] {
  const tools = getStatusTools(context);
  const targets = tools.options.map((option) => option.value);
  if (tools.quickAction) targets.push(tools.quickAction.status);
  return [...new Set(targets)].filter((status) => status !== context.status);
}

/** When a delivered order completes on its own if the client lab does not respond. */
export function getAutoCompleteAt(deliveredAt: string, autoCompleteHours: number): Date {
  return new Date(new Date(deliveredAt).getTime() + autoCompleteHours * 60 * 60 * 1000);
}

/** The chat opens once work has started and closes when the order is finished. */
export function canSendMessages(status: OrderStatus): boolean {
  return status !== "ASSIGNED" && status !== "COMPLETED" && status !== "CANCELLED";
}

/** Orders that still occupy a service lab. */
export function isOpenStatus(status: OrderStatus): boolean {
  return status !== "COMPLETED" && status !== "CANCELLED";
}
