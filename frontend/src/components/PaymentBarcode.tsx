import React, { useMemo } from 'react';

interface Props {
  value: string;
  label?: string;
  sublabel?: string;
  height?: number;
}

/**
 * Deterministic visual barcode SVG generator (Code-128-style bar pattern)
 * for ticket receipts and payment references without external dependencies.
 */
function buildBars(text: string): number[] {
  const widths: number[] = [2, 1, 2, 1, 1, 2]; // start guard
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    for (let bit = 0; bit < 6; bit++) {
      const isWide = ((code >> bit) & 1) === 1;
      widths.push(isWide ? 3 : 1);
    }
    widths.push(1); // inter-character gap
  }
  widths.push(2, 1, 1, 2, 2, 1); // stop guard
  return widths;
}

export const PaymentBarcode: React.FC<Props> = ({
  value,
  label = 'Payment Barcode',
  sublabel,
  height = 68,
}) => {
  const { rects, totalWidth } = useMemo(() => {
    const bars = buildBars(value || 'TICKET');
    let x = 12;
    const out: Array<{ x: number; w: number }> = [];
    bars.forEach((w, idx) => {
      if (idx % 2 === 0) {
        out.push({ x, w });
      }
      x += w;
    });
    return { rects: out, totalWidth: x + 12 };
  }, [value]);

  return (
    <div className="rounded-xl border border-slate-700 bg-white p-4 text-center text-slate-900 shadow-sm">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className="flex justify-center overflow-x-auto">
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${totalWidth} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Barcode for ${value}`}
          className="max-w-md"
        >
          <rect width={totalWidth} height={height} fill="#ffffff" />
          {rects.map((r, i) => (
            <rect key={i} x={r.x} y={4} width={r.w} height={height - 8} fill="#0f172a" />
          ))}
        </svg>
      </div>
      <div className="mt-2 font-mono text-sm font-semibold tracking-widest text-slate-800">
        {value}
      </div>
      {sublabel && <div className="mt-1 text-xs text-slate-500">{sublabel}</div>}
    </div>
  );
};