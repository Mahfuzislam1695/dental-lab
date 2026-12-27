import { ServiceCard } from "@/components/order-forms/service-card";
import type { ServiceDetail } from "@/types/order";

/** The service ordered for each tooth. */
export function ServiceList({ services }: { services: ServiceDetail[] }) {
  return (
    <ul aria-label="Ordered services" className="flex flex-col gap-4">
      {services.map((service) => (
        <ServiceCard key={service.teethName} service={service} />
      ))}
    </ul>
  );
}
