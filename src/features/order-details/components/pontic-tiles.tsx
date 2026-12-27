import { ToothIcon } from "@/components/order-forms/tooth-icon";

function PonticTile({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div className="h-full border border-pontic-border bg-pontic p-2 text-center">
      <ToothIcon className="mx-auto size-16 text-azure" />
      <p className="text-sm font-semibold">
        <span className="sr-only">{label}: </span>
        {value}
      </p>
    </div>
  );
}

/** The chosen pontic design and embrasure contact, shown as two tooth tiles. */
export function PonticTiles({
  ponticDesign,
  contacts,
}: {
  ponticDesign: string | undefined;
  contacts: string | undefined;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 md:gap-6">
      <PonticTile label="Pontic design" value={ponticDesign} />
      <PonticTile label="Embrasure contact" value={contacts} />
    </div>
  );
}
