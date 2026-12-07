import { hasPermission } from "@/lib/auth/rbac";
import { requirePageAuth } from "@/lib/auth/server";
import { getComplaintsByReporter } from "@/lib/data/complaints";
import { getUnitsList } from "@/lib/data/overview";
import {
  getDisabilityProfileByEmail,
  listAssistanceRequests,
} from "@/lib/data/portal-store";
import { StudentPortalView } from "@/components/student-portal-view";

export const dynamic = "force-dynamic";

export default async function StudentPortalPage() {
  const session = await requirePageAuth("portal:access");
  const units = await getUnitsList();
  const initialTickets = await getComplaintsByReporter(session.email, session.name);
  const initialAssistance = listAssistanceRequests({ requesterEmail: session.email });
  const initialProfile = getDisabilityProfileByEmail(session.email);

  return (
    <StudentPortalView
      user={session}
      units={units}
      initialTickets={initialTickets}
      initialAssistance={initialAssistance}
      initialProfile={initialProfile}
      canSubmitAssistance={hasPermission(session.role, "assistance:create")}
      canSubmitSurvey={hasPermission(session.role, "survey:submit")}
    />
  );
}
