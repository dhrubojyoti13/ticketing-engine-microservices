// frontend/src/components/GatewayPaymentPanel.tsx
import React, { useState } from 'react';
import type {
  BookingResponse,
  ConfirmPaymentRequest,
  PaymentIntentResponse,
  PaymentProvider,
} from '../types/ticketing';

interface Props {
  booking: BookingResponse;
  intent: PaymentIntentResponse;
  provider: PaymentProvider;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: (payload: ConfirmPaymentRequest) => Promise<void>;
  onCancel: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

async function ensureRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const GatewayPaymentPanel: React.FC<Props> = ({
  booking,
  intent,
  provider,
  isSubmitting,
  error,
  onConfirm,
  onCancel,
}) => {
  const [token, setToken] = useState('tok_visa_test_success');

  const amountLabel = new Intl.NumberFormat(booking.currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: booking.currency || 'INR',
  }).format(booking.totalAmountCents / 100);

  const handleRazorpay = async () => {
    const loaded = await ensureRazorpayScript();
    if (!loaded || !window.Razorpay || !intent.checkoutKey || !intent.orderId) {
      await onConfirm({
        paymentId: intent.paymentId,
        provider: 'CARD_TOKEN',
        paymentMethodToken: token,
      });
      return;
    }

    const rzp = new window.Razorpay({
      key: intent.checkoutKey,
      amount: booking.totalAmountCents,
      currency: booking.currency || 'INR',
      order_id: intent.orderId,
      name: 'Ticketing Engine',
      description: `Booking ${booking.bookingRef}`,
      handler: (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        void onConfirm({
          paymentId: intent.paymentId,
          provider: 'RAZORPAY',
          gatewayOrderId: response.razorpay_order_id,
          gatewayPaymentId: response.razorpay_payment_id,
          gatewaySignature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: () => {
          // Keep hold active until TTL or explicit cancel
        },
      },
    });
    rzp.open();
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-6 text-slate-100">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Pay {amountLabel}</h2>
          <p className="text-xs text-slate-400">Booking: {booking.bookingRef}</p>
        </div>
        <span className="rounded bg-slate-800 px-2.5 py-1 text-xs font-mono">{provider}</span>
      </div>

      {provider === 'RAZORPAY' ? (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleRazorpay()}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {isSubmitting ? 'Verifying Payment...' : `Launch Razorpay (${amountLabel})`}
        </button>
      ) : (
        <div className="space-y-3">
          <select
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="tok_visa_test_success">Test Card •••• 4242 (Approve)</option>
            <option value="tok_charge_declined">Test Card •••• 0002 (Decline)</option>
          </select>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              void onConfirm({
                paymentId: intent.paymentId,
                provider,
                paymentMethodToken: token,
              })
            }
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {isSubmitting ? 'Confirming...' : `Confirm Payment (${amountLabel})`}
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={isSubmitting}
        onClick={onCancel}
        className="w-full rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
      >
        Cancel & Return to Seats
      </button>
    </div>
  );
};