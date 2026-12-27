import { AUDIENCES, SECTION_IDS } from "../content";
import { AudienceCard } from "./audience-card";

export function AudiencesSection() {
  return (
    <section
      id={SECTION_IDS.audiences}
      aria-labelledby="audiences-heading"
      className="mx-auto max-w-6xl scroll-mt-16 px-6 pt-24"
    >
      <div className="max-w-2xl text-white">
        <p className="mb-3 flex items-center gap-2 font-mono text-xs font-medium tracking-widest text-nav-muted uppercase">
          <span aria-hidden className="h-0.5 w-5 rounded-full bg-wax" />
          Three roles, one order
        </p>
        <h2
          id="audiences-heading"
          className="text-5xl font-semibold tracking-tight max-sm:text-4xl"
        >
          Who it is for
        </h2>
        <p className="mt-4 text-lg text-nav-muted">
          Everyone involved in an order works in the same place, each with their own view of it.
        </p>
      </div>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {AUDIENCES.map((audience) => (
          <AudienceCard key={audience.title} audience={audience} />
        ))}
      </ul>
    </section>
  );
}
