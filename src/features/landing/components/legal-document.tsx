import Link from "next/link";

import { legal, type LegalSection } from "@/config/legal";
import { formatDateKey } from "@/lib/format";

import { PublicPageShell } from "./public-page-shell";

interface LegalDocumentProps {
  title: string;
  sections: readonly LegalSection[];
}

/** A legal text as a public page: its date, its sections and how to reach the company. */
export function LegalDocument({ title, sections }: LegalDocumentProps) {
  const { company } = legal;

  return (
    <PublicPageShell title={title} lead={`Last updated on ${formatDateKey(legal.lastUpdated)}`}>
      {!legal.reviewed && (
        <p
          role="note"
          className="mb-8 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Draft: this text is a template and has not been reviewed by a lawyer yet.
        </p>
      )}
      <div className="space-y-8 text-gray-700">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-gray-900">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-3 leading-7">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <section>
          <h2 className="text-xl font-semibold text-gray-900">Contact</h2>
          <p className="mt-3 leading-7">
            {company.name}
            {company.address && `, ${company.address}`}.{" "}
            {company.privacyEmail ? (
              <>
                Write to{" "}
                <a href={`mailto:${company.privacyEmail}`} className="text-[#6f42c1] underline">
                  {company.privacyEmail}
                </a>{" "}
                or use the{" "}
              </>
            ) : (
              "Questions reach us through the "
            )}
            <Link href="/contact" className="text-[#6f42c1] underline">
              contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </PublicPageShell>
  );
}
