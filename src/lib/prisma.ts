import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  dbReachableCache?: { ok: boolean; checkedAt: number };
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn"] : [],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const CACHE_TTL_MS = 15_000;

export async function canUseDatabase(): Promise<boolean> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;

  const cached = globalForPrisma.dbReachableCache;
  if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
    return cached.ok;
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    globalForPrisma.dbReachableCache = { ok: true, checkedAt: Date.now() };
    return true;
  } catch {
    globalForPrisma.dbReachableCache = { ok: false, checkedAt: Date.now() };
    return false;
  }
}

export function markDatabaseUnavailable() {
  globalForPrisma.dbReachableCache = { ok: false, checkedAt: Date.now() };
}
