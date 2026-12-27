import { AUDIENCES, SECTION_IDS } from "../content";
import { AudienceCard } from "./audience-card";

export function AudiencesSection() {
  return (
    <section
      id={SECTION_IDS.audiences}
      aria-labelledby="audiences-heading"
      className="container mx-auto scroll-mt-20 px-4 py-12"
    >
      <div className="flex flex-col items-center text-center text-white">
        <h2 id="audiences-heading" className="text-6xl font-bold max-sm:text-4xl">
          Who it is for
        </h2>
        <p className="mt-4 mb-8 max-w-2xl">
          Everyone involved in an order works in the same place, each with their own view of it.
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {AUDIENCES.map((audience) => (
          <AudienceCard key={audience.title} audience={audience} />
        ))}
      </ul>
    </section>
  );
}
