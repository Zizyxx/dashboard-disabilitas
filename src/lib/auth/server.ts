import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { verifyCsrfOrigin } from "../security";
import { hasPermission, type Permission } from "./rbac";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
  type SessionUser,
} from "./session";

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requirePageAuth(
  requiredPermission?: Permission
): Promise<SessionUser> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (requiredPermission && !hasPermission(session.role, requiredPermission)) {
    redirect("/forbidden");
  }
  return session;
}

export async function requireApiAuth(
  req: NextRequest,
  requiredPermission?: Permission
): Promise<{ session: SessionUser } | { error: NextResponse }> {
  const csrfError = verifyCsrfOrigin(req);
  if (csrfError) {
    return { error: csrfError };
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Autentikasi diperlukan. Silakan masuk terlebih dahulu." },
        { status: 401 }
      ),
    };
  }

  if (requiredPermission && !hasPermission(session.role, requiredPermission)) {
    return {
      error: NextResponse.json(
        { error: "Akses ditolak. Peran Anda tidak memiliki izin untuk aksi ini." },
        { status: 403 }
      ),
    };
  }

  return { session };
}
