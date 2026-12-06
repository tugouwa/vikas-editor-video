"use client";

import { QRCodeCanvas } from "qrcode.react";

/** A real, scannable QR code rendered on a canvas (so tests and visitors both
 * see a genuine code, not text). The value is the entry's verified VN template
 * share link. */
export function VnQrCanvas({ value, label }: { value: string; label: string }) {
  return (
    <QRCodeCanvas
      value={value}
      size={150}
      marginSize={2}
      level="M"
      role="img"
      aria-label={label}
    />
  );
}
