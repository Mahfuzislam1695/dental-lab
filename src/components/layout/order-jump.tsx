"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/** Box in the top bar that opens an order by its number from any page. */
export function OrderJump() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <form
      role="search"
      className="relative max-md:hidden"
      onSubmit={(event) => {
        event.preventDefault();
        const orderId = Number(value.replace("#", "").trim());
        if (!Number.isInteger(orderId) || orderId <= 0) return;
        setValue("");
        router.push(`/order/${orderId}`);
      }}
    >
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-hint"
      />
      <input
        type="text"
        inputMode="numeric"
        aria-label="Open an order by its number"
        placeholder="Go to order #"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="h-9 w-44 rounded-lg border border-rule bg-surface pr-3 pl-9 font-mono text-sm text-ink outline-none transition-[border-color,box-shadow,width] placeholder:font-sans placeholder:text-muted-foreground focus:w-56 focus:border-primary focus:ring-3 focus:ring-primary/15"
      />
    </form>
  );
}
