import { cn } from "@/lib/utils";

/** Two equal columns of fields, stacked on small screens. Three quarters wide on desktop. */
export function FormColumns({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-2 grid gap-x-8 gap-y-2 sm:grid-cols-2 md:w-3/4", className)}
      {...props}
    />
  );
}

/** Right-aligned row for a form's submit buttons. */
export function FormActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-8 grid gap-4 sm:flex sm:flex-row-reverse md:w-3/4", className)}
      {...props}
    />
  );
}
