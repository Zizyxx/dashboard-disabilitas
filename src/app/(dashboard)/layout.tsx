import { DashboardShell } from "@/components/dashboard-shell";
import { requirePageAuth } from "@/lib/auth/server";
import { getUnitsList } from "@/lib/data/overview";
import { listNotifications } from "@/lib/data/portal-store";
import { canUseDatabase } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requirePageAuth();
  const [units, dbOk] = await Promise.all([getUnitsList(), canUseDatabase()]);
  const notifications = listNotifications(session.email, session.role);

  return (
    <DashboardShell
      user={session}
      units={units}
      initialNotifications={notifications}
      dataSource={dbOk ? "postgresql" : "demo-memory"}
    >
      {children}
    </DashboardShell>
  );
}
