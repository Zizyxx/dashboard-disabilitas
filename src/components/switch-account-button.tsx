"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";

export function SwitchAccountButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSwitch() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="md"
      disabled={busy}
      onClick={() => void handleSwitch()}
    >
      {busy ? "Mengeluarkan..." : "Ganti Akun"}
    </Button>
  );
}
