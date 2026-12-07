import { requirePageAuth } from "@/lib/auth/server";
import { getIntegrationState } from "@/lib/data/portal-store";
import { IntegrationAdminView } from "@/components/integration-admin-view";

export const dynamic = "force-dynamic";

export default async function IntegrationAdminPage() {
  await requirePageAuth("integration:manage");
  const state = getIntegrationState();

  return (
    <IntegrationAdminView
      initialConnectors={state.connectors}
      initialLogs={state.syncLogs}
    />
  );
}
