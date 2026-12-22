import React, { useState } from 'react';
import type { BookingResponse, PaymentIntentResult } from '../types/ticketing';

interface Props {
  booking: BookingResponse;
  payment: PaymentIntentResult | null;
  secondsLeft: number;
  isSettling: boolean;
  error: string | null;
  onConfirmPayment: (token: string) => Promise<void>;
  onCancel: () => void;
}

export const PaymentCheckoutModal: React.FC<Props> = ({
  booking,
  payment,
  secondsLeft,
  isSettling,
  error,
  onConfirmPayment,
  onCancel,
}) => {
  const [cardholder, setCardholder] = useState('');
  const [token, setToken] = useState('tok_visa_test_success');

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const formattedTotal = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format((booking.totalAmountCents ?? 0) / 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardholder.trim()) return;
    await onConfirmPayment(token);
  };

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-semibold">Complete Payment</h2>
          <p className="text-xs text-slate-400">Booking Ref: {booking.bookingRef}</p>
        </div>
        <span className="rounded-md bg-amber-500/15 px-3 py-1 text-sm font-mono text-amber-300">
          Hold: {mins}:{secs}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Seats</span>
          <span className="font-semibold text-white">{formattedTotal}</span>
        </div>

        <label className="block text-sm">
          <span className="text-slate-300">Cardholder Name</span>
          <input
            type="text"
            required
            value={cardholder}
            onChange={(e) => setCardholder(e.target.value)}
            placeholder="Alex Rivera"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-indigo-500"
          />
        </label>

        <label className="block text-sm">
          <span className="text-slate-300">Payment Method Token (Gateway / PSP)</span>
          <select
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-indigo-500"
          >
            <option value="tok_visa_test_success">Test Card •••• 4242 (Approved)</option>
            <option value="tok_charge_declined">Test Card •••• 0002 (Declined)</option>
          </select>
        </label>

        {payment && (
          <p className="text-xs text-slate-400">
            Intent: <span className="font-mono">{payment.paymentId}</span> ({payment.status})
          </p>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            disabled={isSettling}
            onClick={onCancel}
            className="w-1/3 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSettling || secondsLeft === 0}
            className="w-2/3 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {isSettling ? 'Confirming Saga...' : `Pay ${formattedTotal}`}
          </button>
        </div>
      </form>
    </div>
  );
};