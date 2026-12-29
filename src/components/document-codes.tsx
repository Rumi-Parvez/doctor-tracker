"use client";

import { useEffect, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import JsBarcode from "jsbarcode";

export function BarcodeSvg({ value, height = 38 }: { value: string; height?: number }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current || !value) return;
    try {
      JsBarcode(ref.current, value, {
        format: "CODE128",
        width: 1.4,
        height,
        displayValue: true,
        fontSize: 10,
        margin: 2,
        background: "transparent",
        lineColor: "#0f172a",
      });
    } catch {
      // Ignore invalid barcode characters
    }
  }, [value, height]);

  return <svg ref={ref} className="max-w-full" aria-label={`Barcode ${value}`} />;
}

export function DocumentVerificationCodes({
  code,
  qrValue,
  label = "Digital Verification",
}: {
  code: string;
  qrValue: string;
  label?: string;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <QRCodeSVG value={qrValue} size={74} level="M" includeMargin={false} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-teal-700 uppercase">{label}</p>
          <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">{code}</p>
          <p className="mt-1 text-[10.5px] leading-snug text-slate-500">
            Scan QR code to verify document authenticity digitally.
          </p>
        </div>
      </div>
      <div className="w-full overflow-x-auto sm:w-auto sm:text-right">
        <BarcodeSvg value={code} height={34} />
      </div>
    </div>
  );
}
