import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { getUnitsList } from "@/lib/data/overview";
import { listDosenSupports } from "@/lib/data/portal-store";
import { DosenSupportView } from "@/components/dosen-support-view";

export const dynamic = "force-dynamic";

export default async function DosenSupportPage() {
  const session = await requirePageAuth("dosen:support_log");
  const units = await getUnitsList();
  const canViewAll = hasPermission(session.role, "dashboard:view");
  const canManageSupport = hasPermission(session.role, "assistance:manage");
  const records = listDosenSupports(canViewAll ? undefined : session.email);

  return (
    <DosenSupportView
      user={session}
      units={units}
      initialRecords={records}
      canManageSupport={canManageSupport}
    />
  );
}
