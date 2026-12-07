import { ComplaintsAndSatisfactionView } from "@/components/complaints-view";
import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { getComplaintsAndSatisfactionData } from "@/lib/data/complaints";
import { getUnitsList } from "@/lib/data/overview";
import { listAssistanceRequests } from "@/lib/data/portal-store";
import { parseFilters } from "@/lib/filters";

export const dynamic = "force-dynamic";

export default async function ComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePageAuth("complaints:view");
  const params = await searchParams;
  const filters = parseFilters(params);

  const [data, units] = await Promise.all([
    getComplaintsAndSatisfactionData(filters),
    getUnitsList(),
  ]);

  const canManage = hasPermission(session.role, "complaint:manage");
  const canManageAssistance = hasPermission(session.role, "assistance:manage");
  const canExport = hasPermission(session.role, "reports:export");
  const restrictToUnitCode =
    session.role === "PETUGAS_UNIT" ? session.unitCode : undefined;
  const assistanceRequests = canManageAssistance
    ? listAssistanceRequests(
        restrictToUnitCode ? { unitCode: restrictToUnitCode } : undefined
      )
    : [];

  return (
    <ComplaintsAndSatisfactionView
      units={units}
      statusCounts={data.statusCounts}
      tickets={data.tickets}
      satisfaction={data.satisfaction}
      canManage={canManage}
      canManageAssistance={canManageAssistance}
      canExport={canExport}
      restrictToUnitCode={restrictToUnitCode}
      initialAssistance={assistanceRequests}
    />
  );
}
