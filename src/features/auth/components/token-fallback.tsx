import { Spinner } from "@/components/ui/spinner";

/** Shown while a page that reads a token from its URL is prerendered or loading. */
export function TokenFallback() {
  return (
    <div className="mt-8 flex justify-center">
      <Spinner aria-label="Loading" className="size-6 text-brand-solid-fg" />
    </div>
  );
}
