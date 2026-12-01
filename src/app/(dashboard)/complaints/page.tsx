import { ComplaintsAndSatisfactionView } from "@/components/complaints-view";
import { getComplaintsAndSatisfactionData } from "@/lib/data/complaints";
import { getUnitsList } from "@/lib/data/overview";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export default async function ComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);

  const [data, units] = await Promise.all([
    getComplaintsAndSatisfactionData(filters),
    getUnitsList(),
  ]);

  return (
    <ComplaintsAndSatisfactionView
      units={units}
      statusCounts={data.statusCounts}
      tickets={data.tickets}
      satisfaction={data.satisfaction}
    />
  );
}
