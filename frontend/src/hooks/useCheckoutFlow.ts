import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  confirmPayment,
  createBookingHold,
  createPaymentIntent,
  getBooking,
  getPaymentStatus,
} from '../api/ticketingApi';
import type {
  BookingResponse,
  ConfirmPaymentRequest,
  PaymentIntentResponse,
  PaymentProvider,
  TelemetryEvent,
} from '../types/ticketing';

type CheckoutStep = 'SELECTING' | 'HOLDING' | 'PAYING' | 'SETTLING' | 'CONFIRMED' | 'FAILED';

function makeEvent(
  service: TelemetryEvent['service'],
  method: string,
  path: string,
  statusCode: number,
  startedAt: number,
  note: string
): TelemetryEvent {
  return {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    service,
    method,
    path,
    statusCode,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    note,
  };
}

export function useCheckoutFlow(showId: number, provider: PaymentProvider) {
  const [step, setStep] = useState<CheckoutStep>('SELECTING');
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);
  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const bookingKeyRef = useRef<string | null>(null);
  const paymentKeyRef = useRef<string | null>(null);

  const pushEvent = useCallback((ev: TelemetryEvent) => {
    setTelemetry((prev) => [ev, ...prev].slice(0, 50));
  }, []);

  useEffect(() => {
    if (!booking?.holdExpiresAt || step === 'CONFIRMED' || step === 'FAILED') return;

    const tick = () => {
      const diff = Math.max(0, Math.floor((Date.parse(booking.holdExpiresAt) - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        setStep('FAILED');
        setError('Seat hold expired. Select seats again to start a new hold.');
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [booking?.holdExpiresAt, step]);

  const toggleSeat = useCallback(
    (seatId: number) => {
      if (step !== 'SELECTING') return;
      setError(null);
      setSelectedSeatIds((prev) =>
        prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
      );
    },
    [step]
  );

  const startHold = useCallback(
    async (customerEmail: string, customerName?: string) => {
      if (selectedSeatIds.length === 0) {
        setError('Select at least one seat to continue.');
        return;
      }

      setError(null);
      setStep('HOLDING');
      bookingKeyRef.current ??= crypto.randomUUID();
      paymentKeyRef.current = null;

      const t0 = performance.now();
      try {
        const created = await createBookingHold(
          { showId, seatIds: selectedSeatIds, customerEmail, customerName },
          bookingKeyRef.current
        );
        pushEvent(makeEvent('BOOKING', 'POST', '/api/bookings', 201, t0, `Hold ${created.bookingRef}`));
        setBooking(created);

        const t1 = performance.now();
        paymentKeyRef.current = crypto.randomUUID();
        const paymentIntent = await createPaymentIntent(
          {
            bookingRef: created.bookingRef,
            provider,
            currency: created.currency || 'INR',
            customerEmail,
          },
          paymentKeyRef.current
        );
        pushEvent(
          makeEvent('PAYMENT', 'POST', '/api/payments/intents', 201, t1, `Intent ${paymentIntent.paymentId}`)
        );
        setIntent(paymentIntent);
        setStep('PAYING');
      } catch (err) {
        setStep('SELECTING');
        const status = err instanceof ApiError ? err.status : 500;
        const msg = err instanceof Error ? err.message : 'Failed to reserve seats.';
        pushEvent(makeEvent('BOOKING', 'POST', '/api/bookings', status, t0, msg));
        setError(status === 409 ? 'One or more seats were taken. Refresh the seat map.' : msg);
      }
    },
    [provider, pushEvent, selectedSeatIds, showId]
  );

  const confirmAndSettle = useCallback(
    async (payload: ConfirmPaymentRequest) => {
      if (!booking) return;

      setError(null);
      setStep('SETTLING');
      const key = paymentKeyRef.current ?? crypto.randomUUID();
      paymentKeyRef.current = key;

      const t0 = performance.now();
      try {
        const confirmed = await confirmPayment(payload, `${key}:confirm`);
        pushEvent(
          makeEvent('PAYMENT', 'POST', `/api/payments/${payload.paymentId}/confirm`, 200, t0, confirmed.status)
        );
        setIntent(confirmed);

        for (let attempt = 0; attempt < 12; attempt++) {
          const tPoll = performance.now();
          const [latestBooking, latestPayment] = await Promise.all([
            getBooking(booking.bookingRef),
            getPaymentStatus(confirmed.paymentId),
          ]);
          pushEvent(
            makeEvent(
              'IDEMPOTENCY',
              'GET',
              `/api/bookings/${booking.bookingRef}`,
              200,
              tPoll,
              `${latestBooking.status}/${latestPayment.status}`
            )
          );
          setBooking(latestBooking);
          setIntent(latestPayment);

          if (latestBooking.status === 'CONFIRMED' && latestPayment.status === 'SUCCEEDED') {
            setStep('CONFIRMED');
            return;
          }
          if (latestBooking.status === 'EXPIRED' || latestPayment.status === 'FAILED') {
            setStep('FAILED');
            setError(latestPayment.error ?? 'Payment failed and seat hold was released.');
            return;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }

        setStep('PAYING');
        setError('Settlement is still in progress. Retry confirmation/status check.');
      } catch (err) {
        setStep('PAYING');
        const status = err instanceof ApiError ? err.status : 500;
        const msg = err instanceof Error ? err.message : 'Payment confirmation failed.';
        pushEvent(makeEvent('PAYMENT', 'POST', `/api/payments/${payload.paymentId}/confirm`, status, t0, msg));
        setError(msg);
      }
    },
    [booking, pushEvent]
  );

  const reset = useCallback(() => {
    bookingKeyRef.current = null;
    paymentKeyRef.current = null;
    setBooking(null);
    setIntent(null);
    setSelectedSeatIds([]);
    setError(null);
    setStep('SELECTING');
  }, []);

  return {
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
  };
}