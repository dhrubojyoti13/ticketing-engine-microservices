import React, { useEffect, useState } from 'react';
import { fetchShowSeats } from '../api/ticketingApi';
import { GatewayPaymentPanel } from '../components/GatewayPaymentPanel';
import { PaymentBarcode } from '../components/PaymentBarcode';
import { TelemetryFeed } from '../components/TelemetryFeed';
import { useCheckoutFlow } from '../hooks/useCheckoutFlow';
import type { PaymentProvider, Seat } from '../types/ticketing';

interface Props {
  showId?: number;
}

const DEFAULT_PROVIDER =
  ((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env
    .VITE_PAYMENT_PROVIDER as PaymentProvider) ?? 'RAZORPAY';

function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: currency || 'INR',
  }).format(cents / 100);
}

export const ShowCheckoutPage: React.FC<Props> = ({ showId = 1 }) => {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  const {
    step,
    selectedSeatIds,
    booking,
    intent,
    telemetry,
    error,
    secondsLeft,
    toggleSeat,
    startHold,
    confirmAndSettle,
    reset,
  } = useCheckoutFlow(showId, DEFAULT_PROVIDER);

  const loadSeats = async () => {
    setLoadingSeats(true);
    setLoadError(null);
    try {
      const data = await fetchShowSeats(showId);
      setSeats(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load seat map.');
    } finally {
      setLoadingSeats(false);
    }
  };

  useEffect(() => {
    void loadSeats();
  }, [showId, step]);

  const selectedSeats = seats.filter((s) => selectedSeatIds.includes(s.id));
  const currency = selectedSeats[0]?.currency ?? seats[0]?.currency ?? 'INR';
  const totalCents = selectedSeats.reduce((sum, s) => sum + s.priceCents, 0);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (step === 'CONFIRMED' && booking && intent) {
    const receiptCode = `${booking.bookingRef}-${intent.paymentId}`;
    return (
      <div className="mx-auto max-w-2xl space-y-6 p-6 text-slate-100">
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-6">
          <h1 className="text-2xl font-bold text-emerald-300">Payment Confirmed</h1>
          <p className="mt-1 text-sm text-slate-300">
            Your seats are booked and notification dispatch has been queued.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-slate-400">Booking Ref</span>
              <div className="font-mono text-white">{booking.bookingRef}</div>
            </div>
            <div>
              <span className="text-slate-400">Payment ID</span>
              <div className="font-mono text-white">{intent.paymentId}</div>
            </div>
            <div>
              <span className="text-slate-400">Amount Paid</span>
              <div className="font-semibold text-white">
                {formatMoney(booking.totalAmountCents, booking.currency)}
              </div>
            </div>
            <div>
              <span className="text-slate-400">Seats</span>
              <div className="text-white">{booking.seatIds.length} reserved</div>
            </div>
          </div>

          <div className="mt-6">
            <PaymentBarcode
              value={receiptCode}
              label="Entry & Payment Verification Barcode"
              sublabel={`Show #${booking.showId} • ${customerEmail || 'Verified Buyer'}`}
            />
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 rounded-lg border border-emerald-500/50 px-4 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-900/40"
            >
              Print Ticket
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              Book Another Show
            </button>
          </div>
        </div>

        <TelemetryFeed events={telemetry} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-6 text-slate-100">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Ticketing Checkout — Show #{showId}</h1>
          <p className="text-xs text-slate-400">
            Idempotent seat hold • Saga/Outbox settlement • Provider: {DEFAULT_PROVIDER}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadSeats()}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:bg-slate-800"
        >
          Refresh Seats
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {(error || loadError) && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
              {error ?? loadError}
            </div>
          )}

          {(step === 'PAYING' || step === 'SETTLING') && booking && intent ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm">
                <span className="text-amber-200">Seats held for checkout</span>
                <span className="font-mono font-semibold text-amber-300">
                  {mins}:{secs}
                </span>
              </div>

              <PaymentBarcode
                value={intent.paymentId}
                label="Pending Payment Reference"
                sublabel={`Booking ${booking.bookingRef} • ${formatMoney(
                  booking.totalAmountCents,
                  booking.currency
                )}`}
                height={52}
              />

              <GatewayPaymentPanel
                booking={booking}
                intent={intent}
                provider={DEFAULT_PROVIDER}
                isSubmitting={step === 'SETTLING'}
                error={error}
                onConfirm={confirmAndSettle}
                onCancel={reset}
              />
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <div className="mb-4 flex items-center justify-between text-xs text-slate-400">
                  <span>Select available seats</span>
                  <div className="flex gap-3">
                    <span>Available</span>
                    <span className="text-indigo-400">Selected</span>
                    <span className="text-slate-600">Held/Confirmed</span>
                  </div>
                </div>

                {loadingSeats ? (
                  <p className="py-8 text-center text-sm text-slate-400">Loading seat map...</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
                    {seats.map((seat) => {
                      const isSelected = selectedSeatIds.includes(seat.id);
                      const disabled = seat.status !== 'AVAILABLE' || step === 'HOLDING';
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => toggleSeat(seat.id)}
                          title={`${seat.label} (${seat.tier}) — ${formatMoney(
                            seat.priceCents,
                            seat.currency
                          )}`}
                          className={`rounded-lg border px-2 py-3 text-xs font-medium transition ${
                            disabled
                              ? 'cursor-not-allowed border-slate-800 bg-slate-950/60 text-slate-600'
                              : isSelected
                                ? 'border-indigo-400 bg-indigo-600 text-white'
                                : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-indigo-500'
                          }`}
                        >
                          <div>{seat.label}</div>
                          <div className="text-[10px] opacity-75">{seat.tier}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    <span className="text-slate-300">Full Name</span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Dhrubojyoti Sarkar"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-indigo-500"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="text-slate-300">Confirmation Email</span>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-indigo-500"
                    />
                  </label>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4">
                  <div>
                    <div className="text-xs text-slate-400">
                      {selectedSeatIds.length} seat(s) selected
                    </div>
                    <div className="text-xl font-bold text-white">
                      {formatMoney(totalCents, currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={
                      selectedSeatIds.length === 0 ||
                      !customerEmail.trim() ||
                      step === 'HOLDING'
                    }
                    onClick={() => void startHold(customerEmail.trim(), customerName.trim())}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {step === 'HOLDING' ? 'Holding Seats...' : 'Hold & Proceed to Payment'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="space-y-4">
          <TelemetryFeed events={telemetry} />
        </div>
      </div>
    </div>
  );
};