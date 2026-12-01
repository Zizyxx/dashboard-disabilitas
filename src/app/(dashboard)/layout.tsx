import { DashboardShell } from "@/components/dashboard-shell";
import { getUnitsList } from "@/lib/data/overview";
import { canUseDatabase } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [units, dbOk] = await Promise.all([getUnitsList(), canUseDatabase()]);

  return (
    <DashboardShell
      units={units}
      dataSource={dbOk ? "postgresql" : "demo-memory"}
    >
      {children}
    </DashboardShell>
  );
}
