import { describe, expect, it } from "vitest";

import { ORDER_STATUSES, type OrderStatus } from "@/types/order";
import type { UserRole } from "@/types/user";

import {
  canSendMessages,
  getAllowedStatuses,
  getAutoCompleteAt,
  getStatusTools,
  isOpenStatus,
  NO_STATUS_MESSAGE,
  type StatusContext,
} from "./order-status";

const PLATFORM_ROLES: UserRole[] = ["admin", "employee"];
const CLIENT_ROLES: UserRole[] = ["clientAdmin", "clientEmployee"];
const SERVICE_ROLES: UserRole[] = ["serviceAdmin", "serviceEmployee"];
const ALL_ROLES: UserRole[] = [...PLATFORM_ROLES, ...CLIENT_ROLES, ...SERVICE_ROLES];

const WORKING_STATUSES: OrderStatus[] = ["IN PROCESS", "PENDING", "DELIVERED", "COMPLETED"];

/** A chat history written by the given roles, oldest first. */
function chat(...senders: UserRole[]): StatusContext["messages"] {
  return senders.map((senderName) => ({ senderName }));
}

describe("cancelled orders", () => {
  it.each(ALL_ROLES)("offer %s nothing at all", (role) => {
    const context: StatusContext = {
      status: "CANCELLED",
      role,
      messages: chat("serviceAdmin", "clientAdmin"),
    };

    expect(getStatusTools(context)).toEqual({
      title: "Order is cancelled",
      options: [],
      showsCurrentStatus: false,
      canCancel: false,
    });
    expect(getAllowedStatuses(context)).toEqual([]);
  });
});

describe.each(PLATFORM_ROLES)("platform role %s", (role) => {
  it.each(["ASSIGNED", "IN PROCESS", "PENDING", "DELIVERED"] as const)(
    "may move a %s order to every other working status and cancel it",
    (status) => {
      const context: StatusContext = { status, role, messages: [] };
      const tools = getStatusTools(context);

      expect(tools.title).toBe("Admin Lab Tools");
      expect(tools.options.map((option) => option.value)).toEqual(WORKING_STATUSES);
      expect(tools.showsCurrentStatus).toBe(true);
      expect(tools.quickAction).toBeUndefined();
      expect(tools.canCancel).toBe(true);
      expect(getAllowedStatuses(context)).toEqual(
        WORKING_STATUSES.filter((target) => target !== status)
      );
    }
  );

  it("may reopen a COMPLETED order but not cancel it", () => {
    const context: StatusContext = { status: "COMPLETED", role, messages: [] };

    expect(getStatusTools(context).canCancel).toBe(false);
    expect(getAllowedStatuses(context)).toEqual(["IN PROCESS", "PENDING", "DELIVERED"]);
  });

  it("never offers ASSIGNED or CANCELLED as a target", () => {
    for (const status of ORDER_STATUSES) {
      const allowed = getAllowedStatuses({ status, role, messages: [] });
      expect(allowed).not.toContain("ASSIGNED");
      expect(allowed).not.toContain("CANCELLED");
    }
  });

  it("is not affected by the chat", () => {
    const withoutChat = getAllowedStatuses({ status: "IN PROCESS", role, messages: [] });
    const withChat = getAllowedStatuses({
      status: "IN PROCESS",
      role,
      messages: chat("serviceAdmin", "clientAdmin", "admin"),
    });

    expect(withChat).toEqual(withoutChat);
  });
});

describe.each(SERVICE_ROLES)("service role %s", (role) => {
  it("starts an ASSIGNED order with one click, whatever the chat says", () => {
    for (const messages of [chat(), chat("admin"), chat("clientAdmin")]) {
      const context: StatusContext = { status: "ASSIGNED", role, messages };
      const tools = getStatusTools(context);

      expect(tools.title).toBe("Service Lab Tools");
      expect(tools.quickAction).toEqual({ label: "Start", status: "IN PROCESS" });
      expect(tools.options).toEqual([]);
      expect(getAllowedStatuses(context)).toEqual(["IN PROCESS"]);
    }
  });

  it("cannot hand over an IN PROCESS order before anybody wrote in the chat", () => {
    const context: StatusContext = { status: "IN PROCESS", role, messages: [] };

    expect(getStatusTools(context).notice).toBe(NO_STATUS_MESSAGE);
    expect(getAllowedStatuses(context)).toEqual([]);
  });

  it.each(["serviceAdmin", "serviceEmployee", "clientAdmin", "clientEmployee"] as const)(
    "may set an IN PROCESS order to pending or delivered when %s wrote last",
    (lastSender) => {
      const context: StatusContext = {
        status: "IN PROCESS",
        role,
        messages: chat("admin", lastSender),
      };
      const tools = getStatusTools(context);

      expect(tools.options).toEqual([
        { label: "Pending", value: "PENDING" },
        { label: "Delivered", value: "DELIVERED" },
      ]);
      expect(tools.notice).toBeUndefined();
      expect(getAllowedStatuses(context)).toEqual(["PENDING", "DELIVERED"]);
    }
  );

  it.each(PLATFORM_ROLES)(
    "has no status to set on an IN PROCESS order while %s wrote last",
    (lastSender) => {
      const context: StatusContext = {
        status: "IN PROCESS",
        role,
        messages: chat("serviceAdmin", lastSender),
      };

      expect(getStatusTools(context).options).toEqual([]);
      expect(getAllowedStatuses(context)).toEqual([]);
    }
  );

  it("has nothing to do with a PENDING order without chat", () => {
    const context: StatusContext = { status: "PENDING", role, messages: [] };
    const tools = getStatusTools(context);

    expect(tools.quickAction).toBeUndefined();
    expect(tools.options).toEqual([]);
    expect(getAllowedStatuses(context)).toEqual([]);
  });

  it("may deliver a PENDING order it asked about, but not mark it answered itself", () => {
    const context: StatusContext = { status: "PENDING", role, messages: chat("serviceAdmin") };
    const tools = getStatusTools(context);

    expect(tools.quickAction).toBeUndefined();
    expect(tools.options).toEqual([{ label: "Delivered", value: "DELIVERED" }]);
    expect(getAllowedStatuses(context)).toEqual(["DELIVERED"]);
  });

  it("may put a PENDING order back in process once the client lab has answered", () => {
    const context: StatusContext = {
      status: "PENDING",
      role,
      messages: chat("serviceAdmin", "clientEmployee"),
    };

    expect(getStatusTools(context).quickAction).toEqual({
      label: "Answered",
      status: "IN PROCESS",
    });
    expect(getAllowedStatuses(context)).toEqual(["DELIVERED", "IN PROCESS"]);
  });

  it("keeps 'Answered' but loses 'Delivered' on a PENDING order when the platform wrote last", () => {
    const context: StatusContext = {
      status: "PENDING",
      role,
      messages: chat("serviceAdmin", "clientAdmin", "employee"),
    };

    expect(getStatusTools(context).options).toEqual([]);
    expect(getAllowedStatuses(context)).toEqual(["IN PROCESS"]);
  });

  it("waits for the client lab once the order is DELIVERED", () => {
    const context: StatusContext = {
      status: "DELIVERED",
      role,
      messages: chat("serviceAdmin", "clientAdmin"),
    };

    expect(getStatusTools(context).notice).toBe(NO_STATUS_MESSAGE);
    expect(getAllowedStatuses(context)).toEqual([]);
  });

  it("can change nothing on a COMPLETED order", () => {
    const context: StatusContext = {
      status: "COMPLETED",
      role,
      messages: chat("serviceAdmin", "clientAdmin"),
    };
    const tools = getStatusTools(context);

    expect(tools.title).toBe("Order is complete");
    expect(tools.notice).toBeUndefined();
    expect(getAllowedStatuses(context)).toEqual([]);
  });

  it("can never cancel", () => {
    for (const status of ORDER_STATUSES) {
      expect(getStatusTools({ status, role, messages: chat("clientAdmin") }).canCancel).toBe(false);
    }
  });
});

describe.each(CLIENT_ROLES)("client role %s", (role) => {
  it.each(["ASSIGNED", "IN PROCESS"] as const)(
    "has no status to set while the order is %s",
    (status) => {
      const context: StatusContext = { status, role, messages: chat("serviceAdmin", role) };
      const tools = getStatusTools(context);

      expect(tools.title).toBe("Client Lab Tools");
      expect(tools.notice).toBe(NO_STATUS_MESSAGE);
      expect(getAllowedStatuses(context)).toEqual([]);
    }
  );

  it.each(["clientAdmin", "clientEmployee"] as const)(
    "marks a PENDING order answered after %s wrote the last message",
    (lastSender) => {
      const context: StatusContext = {
        status: "PENDING",
        role,
        messages: chat("serviceAdmin", lastSender),
      };

      expect(getStatusTools(context).quickAction).toEqual({
        label: "Answered",
        status: "IN PROCESS",
      });
      expect(getAllowedStatuses(context)).toEqual(["IN PROCESS"]);
    }
  );

  it.each([
    ["nobody wrote", chat()],
    ["the service lab wrote last", chat("clientAdmin", "serviceEmployee")],
    ["the platform wrote last", chat("clientAdmin", "admin")],
  ])("cannot mark a PENDING order answered when %s", (_case, messages) => {
    const context: StatusContext = { status: "PENDING", role, messages };

    expect(getStatusTools(context).notice).toBe(NO_STATUS_MESSAGE);
    expect(getAllowedStatuses(context)).toEqual([]);
  });

  it("accepts or declines a DELIVERED order, with or without chat", () => {
    for (const messages of [chat(), chat("serviceAdmin")]) {
      const context: StatusContext = { status: "DELIVERED", role, messages };

      expect(getStatusTools(context).options).toEqual([
        { label: "Decline", value: "IN PROCESS" },
        { label: "Accept", value: "COMPLETED" },
      ]);
      expect(getAllowedStatuses(context)).toEqual(["IN PROCESS", "COMPLETED"]);
    }
  });

  it("can change nothing on a COMPLETED order", () => {
    const context: StatusContext = { status: "COMPLETED", role, messages: chat(role) };

    expect(getStatusTools(context).title).toBe("Order is complete");
    expect(getAllowedStatuses(context)).toEqual([]);
  });

  it("can cancel only before the lab has started", () => {
    for (const status of ORDER_STATUSES) {
      expect(getStatusTools({ status, role, messages: chat(role) }).canCancel).toBe(
        status === "ASSIGNED"
      );
    }
  });
});

describe("getAllowedStatuses", () => {
  it.each(ALL_ROLES)("never lists the current status as a target for %s", (role) => {
    for (const status of ORDER_STATUSES) {
      for (const messages of [chat(), chat("serviceAdmin"), chat("serviceAdmin", "clientAdmin")]) {
        expect(getAllowedStatuses({ status, role, messages })).not.toContain(status);
      }
    }
  });
});

describe("getAutoCompleteAt", () => {
  it("adds the review period to the delivery time", () => {
    expect(getAutoCompleteAt("2026-03-10T08:30:00.000Z", 72).toISOString()).toBe(
      "2026-03-13T08:30:00.000Z"
    );
  });

  it("supports periods shorter than a day", () => {
    expect(getAutoCompleteAt("2026-03-10T23:30:00.000Z", 1).toISOString()).toBe(
      "2026-03-11T00:30:00.000Z"
    );
  });
});

describe("canSendMessages", () => {
  it.each([
    ["ASSIGNED", false],
    ["IN PROCESS", true],
    ["PENDING", true],
    ["DELIVERED", true],
    ["COMPLETED", false],
    ["CANCELLED", false],
  ] as const)("%s → %s", (status, expected) => {
    expect(canSendMessages(status)).toBe(expected);
  });
});

describe("isOpenStatus", () => {
  it.each([
    ["ASSIGNED", true],
    ["IN PROCESS", true],
    ["PENDING", true],
    ["DELIVERED", true],
    ["COMPLETED", false],
    ["CANCELLED", false],
  ] as const)("%s → %s", (status, expected) => {
    expect(isOpenStatus(status)).toBe(expected);
  });
});
