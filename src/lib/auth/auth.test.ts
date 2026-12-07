import { describe, expect, it } from "vitest";
import { canAccessRoute, hasPermission } from "./rbac";
import { signSessionToken, verifySessionToken } from "./session";
import { verifyUserCredentials } from "./users";

describe("Authentication & RBAC", () => {
  it("memverifikasi kredensial akun demo yang valid dan menolak sandi salah", () => {
    const ok = verifyUserCredentials("mahasiswa@uinjkt.ac.id", "uin12345");
    expect(ok).not.toBeNull();
    expect(ok?.role).toBe("MAHASISWA");

    const bad = verifyUserCredentials("mahasiswa@uinjkt.ac.id", "wrong-pass");
    expect(bad).toBeNull();
  });

  it("menandatangani dan memverifikasi token sesi HMAC-SHA256 serta menolak manipulasi", async () => {
    const token = await signSessionToken({
      id: "usr-mhs-0102",
      email: "mahasiswa@uinjkt.ac.id",
      name: "Aulia Rahmawati",
      role: "MAHASISWA",
      unitCode: "FSH",
      unitLabel: "Fakultas Syariah & Hukum",
      disabilityType: "TUNANETRA",
    });

    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.role).toBe("MAHASISWA");
    expect(verified?.email).toBe("mahasiswa@uinjkt.ac.id");

    const tampered = `${token.slice(0, -2)}xx`;
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("menerapkan batas izin 6 peran sesuai matriks RBAC", () => {
    // Mahasiswa: portal, aduan, bantuan, survei — dilarang halaman data/admin
    expect(canAccessRoute("MAHASISWA", "/portal")).toBe(true);
    expect(canAccessRoute("MAHASISWA", "/students")).toBe(false);
    expect(canAccessRoute("MAHASISWA", "/admin/integration")).toBe(false);
    expect(hasPermission("MAHASISWA", "complaint:create")).toBe(true);
    expect(hasPermission("MAHASISWA", "complaint:manage")).toBe(false);

    // Dosen: dukungan pembelajaran & portal
    expect(canAccessRoute("DOSEN", "/dosen")).toBe(true);
    expect(canAccessRoute("DOSEN", "/portal")).toBe(true);
    expect(canAccessRoute("DOSEN", "/ai-insight")).toBe(false);

    // Petugas Unit: operasional audit & tiket, tidak punya AI/Data Mahasiswa/Laporan
    expect(canAccessRoute("PETUGAS_UNIT", "/complaints")).toBe(true);
    expect(canAccessRoute("PETUGAS_UNIT", "/audit/physical")).toBe(true);
    expect(canAccessRoute("PETUGAS_UNIT", "/students")).toBe(false);
    expect(hasPermission("PETUGAS_UNIT", "complaint:manage")).toBe(true);

    // Pengelola PLD: dashboard penuh + kelola tiket, bukan integrasi IT
    expect(canAccessRoute("PENGELOLA", "/")).toBe(true);
    expect(canAccessRoute("PENGELOLA", "/students")).toBe(true);
    expect(canAccessRoute("PENGELOLA", "/admin/integration")).toBe(false);

    // Pimpinan: pemantauan & laporan read-only, tidak bisa ubah tiket
    expect(canAccessRoute("PIMPINAN", "/")).toBe(true);
    expect(canAccessRoute("PIMPINAN", "/ai-insight")).toBe(true);
    expect(canAccessRoute("PIMPINAN", "/reports")).toBe(true);
    expect(hasPermission("PIMPINAN", "complaint:manage")).toBe(false);

    // Admin IT: akses integrasi & manajemen penuh
    expect(canAccessRoute("ADMIN_IT", "/admin/integration")).toBe(true);
    expect(hasPermission("ADMIN_IT", "integration:manage")).toBe(true);
  });

  it("tidak memakai NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY sebagai rahasia penandatangan sesi", async () => {
    const prevPub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const prevSecret = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = "test-private-session-secret-0123456789abcdef";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pk_test_first_value";

    const token = await signSessionToken({
      id: "usr-mhs-0102",
      email: "mahasiswa@uinjkt.ac.id",
      name: "Aulia Rahmawati",
      role: "MAHASISWA",
      unitCode: "FSH",
      unitLabel: "Fakultas Syariah & Hukum",
    });

    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "pk_test_changed_value";
    const stillValid = await verifySessionToken(token);
    expect(stillValid?.email).toBe("mahasiswa@uinjkt.ac.id");

    process.env.SESSION_SECRET = "different-private-session-secret-9876543210";
    expect(await verifySessionToken(token)).toBeNull();

    if (prevPub === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = prevPub;
    }
    if (prevSecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = prevSecret;
    }
  });
});
