import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Ticket,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import type { BookingResponse, PaymentIntentResult, Seat } from '../types/ticketing';

interface Props {
  selectedSeats: Seat[];
  userId: string;
  onUserIdChange: (v: string) => void;
  idempotencyKey: string;
  onRegenerateKey: () => void;
  onReserve: () => void;
  onReplay: () => void;
  onSimulateConflict: () => void;
  onSettlePayment: () => void;
  submitting: boolean;
  settling: boolean;
  lastResult: { status: number; latencyMs: number; source: string; data: BookingResponse } | null;
  lastPayment: PaymentIntentResult | null;
}

export function BookingDrawer({
  selectedSeats,
  userId,
  onUserIdChange,
  idempotencyKey,
  onRegenerateKey,
  onReserve,
  onReplay,
  onSimulateConflict,
  onSettlePayment,
  submitting,
  settling,
  lastResult,
  lastPayment,
}: Props) {
  const [copied, setCopied] = useState(false);

  const totalCents = selectedSeats.reduce((acc, s) => acc + s.priceCents, 0);
  const bookingRef = lastResult?.data?.bookingRef?.trim();
  const isBookingOk =
    Boolean(lastResult) &&
    lastResult!.status >= 200 &&
    lastResult!.status < 300 &&
    Boolean(bookingRef);
  const isAlreadySettled = Boolean(lastPayment && lastPayment.bookingRef === bookingRef);

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard?.writeText(idempotencyKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard permission errors
    }
  };

  return (
    <aside className="glass-panel flex flex-col justify-between gap-5 rounded-3xl p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-5 w-5 text-sky-400" />
            <h2 className="text-base font-semibold text-white">Reservation &amp; Saga</h2>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
            IDEMPOTENT
          </span>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Passenger / User ID</label>
          <input
            value={userId}
            onChange={(e) => onUserIdChange(e.target.value)}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-sm text-white outline-none transition focus:border-sky-400"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Idempotency-Key
            </span>
            <button
              type="button"
              onClick={onRegenerateKey}
              className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
            >
              <RotateCcw className="h-3 w-3" /> New UUID
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/90 px-3 py-2 font-mono text-xs text-slate-300">
            <span className="truncate">{idempotencyKey}</span>
            <button
              type="button"
              onClick={handleCopyKey}
              className="text-slate-400 transition hover:text-white"
              title={copied ? 'Copied!' : 'Copy Idempotency-Key'}
            >
              {copied ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Selected ({selectedSeats.length})</span>
            <span className="font-mono text-xs font-semibold text-white">
              {selectedSeats.length ? selectedSeats.map((s) => s.label).join(', ') : 'None'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Total Amount</span>
            <span className="font-mono font-semibold text-sky-300">
              ${(totalCents / 100).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={submitting || selectedSeats.length === 0}
            onClick={onReserve}
            className="rounded-xl bg-linear-to-r from-sky-400 to-indigo-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Reserving...' : 'Reserve Seats'}
          </button>
          <button
            type="button"
            disabled={submitting || (!lastResult && selectedSeats.length === 0)}
            onClick={onReplay}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 transition hover:border-sky-400/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Replay Same Key
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onSimulateConflict}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Zap className="h-3.5 w-3.5" /> Test 409 Race
          </button>
          <button
            type="button"
            disabled={settling || !isBookingOk || isAlreadySettled}
            onClick={onSettlePayment}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CreditCard className="h-3.5 w-3.5" />
            {settling ? 'Settling...' : isAlreadySettled ? 'Settled' : 'Settle :8082'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {lastPayment && (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/25 p-3.5 text-xs">
            <div className="flex items-center justify-between font-semibold text-emerald-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Payment {lastPayment.status}
              </span>
              <span className="font-mono text-[11px]">{lastPayment.latencyMs}ms</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-emerald-200/80">
              {lastPayment.paymentId} · {lastPayment.bookingRef}
            </p>
          </div>
        )}

        {lastResult && (
          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-3.5 text-xs">
            <div className="mb-1.5 flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5 text-slate-300">
                {lastResult.status >= 200 && lastResult.status < 300 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                )}
                {lastResult.source}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                HTTP {lastResult.status} · {lastResult.latencyMs}ms
              </span>
            </div>
            <pre className="max-h-40 overflow-auto font-mono text-[11px] text-slate-300">
              {JSON.stringify(lastResult.data, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </aside>
  );
}