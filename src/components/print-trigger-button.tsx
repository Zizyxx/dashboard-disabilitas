"use client";

import { Printer } from "lucide-react";
import { Button } from "./ui/button";

export function PrintTriggerButton() {
  return (
    <Button variant="primary" size="md" onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>Cetak / Simpan sebagai PDF</span>
    </Button>
  );
}
