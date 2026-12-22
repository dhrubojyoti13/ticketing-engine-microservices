import { useState } from 'react';
import { triggerPaymentSettlement } from '../services/api';

interface TraceLogEntry {
  id: string;
  timestamp: string;
  step: string;
  status: 'INFO' | 'OK' | 'ERROR';
  detail: string;
  latencyMs?: number;
}

interface PaymentSettlementPanelProps {
  bookingRef: string;
  amountCents: number;
  onSettled?: () => void;
}

export function PaymentSettlementPanel({
  bookingRef,
  amountCents,
  onSettled,
}: PaymentSettlementPanelProps) {
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [trace, setTrace] = useState<TraceLogEntry[]>([]);

  function appendTrace(entry: Omit<TraceLogEntry, 'id' | 'timestamp'>) {
    setTrace((prev) => [
      {
        ...entry,
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  }

  async function settle(keyToUse: string, label: string) {
    setBusy(true);
    appendTrace({
      step: label,
      status: 'INFO',
      detail: `POST /api/payments (key=${keyToUse.slice(0, 8)}...)`,
    });

    try {
      const result = await triggerPaymentSettlement(bookingRef, amountCents, keyToUse);
      appendTrace({
        step: `Payment ${result.status}`,
        status: 'OK',
        detail: `paymentId=${result.paymentId} bookingRef=${result.bookingRef}`,
        latencyMs: result.latencyMs,
      });
      onSettled?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown payment error';
      appendTrace({
        step: 'Settlement Rejected',
        status: 'ERROR',
        detail: message,
      });
    } finally {
      setBusy(false);
    }
  }

  function handleNewSettlement() {
    const freshKey = crypto.randomUUID();
    setIdempotencyKey(freshKey);
    void settle(freshKey, 'Settle Booking');
  }

  function handleReplaySameKey() {
    void settle(idempotencyKey, 'Replay Same Key');
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Saga Payment Settlement</h3>
          <p className="text-xs text-slate-500">
            Booking: <span className="font-mono">{bookingRef}</span> &middot; $
            {(amountCents / 100).toFixed(2)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleNewSettlement}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {busy ? 'Processing...' : 'Settle Payment'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleReplaySameKey}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Replay Same Key
          </button>
        </div>
      </div>

      <div className="mb-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
        Active <span className="font-semibold">Idempotency-Key</span>:{' '}
        <span className="font-mono">{idempotencyKey}</span>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Distributed Trace
        </div>
        {trace.length === 0 ? (
          <p className="text-xs text-slate-400">No settlement attempts yet.</p>
        ) : (
          <ul className="max-h-56 space-y-1.5 overflow-y-auto">
            {trace.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <span
                    className={
                      item.status === 'OK'
                        ? 'font-semibold text-emerald-700'
                        : item.status === 'ERROR'
                          ? 'font-semibold text-rose-700'
                          : 'font-semibold text-blue-700'
                    }
                  >
                    {item.step}
                  </span>{' '}
                  <span className="font-mono text-slate-600">{item.detail}</span>
                </div>
                <div className="ml-3 shrink-0 text-slate-400">
                  {item.latencyMs !== undefined ? `${item.latencyMs}ms · ` : ''}
                  {item.timestamp}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}