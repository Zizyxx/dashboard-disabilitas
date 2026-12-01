export interface SupabaseEnvStatus {
  urlConfigured: boolean;
  publishableKeyConfigured: boolean;
  databaseUrlConfigured: boolean;
  projectHost: string | null;
}

export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const rawKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || "";
  const rawDb = process.env.DATABASE_URL?.trim() || "";

  let projectHost: string | null = null;
  if (rawUrl) {
    try {
      projectHost = new URL(rawUrl).hostname;
    } catch {
      projectHost = null;
    }
  }

  return {
    urlConfigured: Boolean(projectHost),
    publishableKeyConfigured: rawKey.length > 0,
    databaseUrlConfigured: rawDb.length > 0,
    projectHost,
  };
}
