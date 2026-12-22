import type { BookingResponse, PaymentIntentResult, ServiceHealth } from '../types/ticketing';

interface ImportMetaEnv {
  VITE_GATEWAY_URL?: string;
  VITE_BOOKING_URL?: string;
  VITE_PAYMENT_URL?: string;
  VITE_NOTIFICATION_URL?: string;
}

const env = (import.meta as ImportMeta & { env: ImportMetaEnv }).env;

export const ENDPOINTS = {
  gateway: env.VITE_GATEWAY_URL ?? 'http://localhost:8080',
  booking: env.VITE_BOOKING_URL ?? 'http://localhost:8081',
  payment: env.VITE_PAYMENT_URL ?? 'http://localhost:8082',
  notification: env.VITE_NOTIFICATION_URL ?? 'http://localhost:8083',
};

export interface BookingCallResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  data: BookingResponse;
  source: 'GATEWAY' | 'BOOKING_DIRECT';
}

export async function createBooking(payload: {
  showId: number;
  seatIds: number[];
  userId: string;
  idempotencyKey: string;
  bypassGateway?: boolean;
}): Promise<BookingCallResult> {
  const base = payload.bypassGateway ? ENDPOINTS.booking : ENDPOINTS.gateway;
  const source = payload.bypassGateway ? 'BOOKING_DIRECT' : 'GATEWAY';
  const started = performance.now();

  const res = await fetch(`${base}/api/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': payload.idempotencyKey,
    },
    body: JSON.stringify({
      showId: payload.showId,
      seatIds: payload.seatIds,
      userId: payload.userId,
    }),
  });

  const latencyMs = Math.round(performance.now() - started);
  const raw = await res.text();
  let data = {} as BookingResponse;

  try {
    data = raw ? (JSON.parse(raw) as BookingResponse) : ({} as BookingResponse);
  } catch {
    data = { message: raw || res.statusText } as BookingResponse;
  }

  return { ok: res.ok, status: res.status, latencyMs, data, source };
}

export async function probeServiceMesh(): Promise<ServiceHealth[]> {
  const services = [
    { id: 'gateway', name: 'Gateway', role: 'Spring Cloud Routing', port: 8080, url: '/health/gateway' },
    { id: 'booking', name: 'Booking', role: 'PostgreSQL 19 + Outbox', port: 8081, url: '/health/booking' },
    { id: 'payment', name: 'Payment', role: 'Saga Settlement', port: 8082, url: '/health/payment' },
    { id: 'notification', name: 'Notification', role: 'Kafka Consumer', port: 8083, url: '/health/notification' },
  ];

  return Promise.all(
    services.map(async (svc) => {
      const started = performance.now();
      try {
        const res = await fetch(svc.url, { signal: AbortSignal.timeout(1800) });
        const latencyMs = Math.round(performance.now() - started);
        let detail = res.ok ? 'Healthy' : `HTTP ${res.status}`;

        try {
          const json = (await res.json()) as {
            status?: string;
            components?: Record<string, { status?: string }>;
          };
          if (json.status === 'UP') {
            detail = 'UP';
          } else if (json.components?.redis?.status === 'DOWN') {
            detail = 'Redis DOWN (DB UP)';
          }
        } catch {
          // ignore non-json actuator body
        }

        return {
          id: svc.id,
          name: svc.name,
          role: svc.role,
          port: svc.port,
          status: res.ok ? 'UP' : 'DEGRADED',
          latencyMs,
          detail,
        };
      } catch {
        return {
          id: svc.id,
          name: svc.name,
          role: svc.role,
          port: svc.port,
          status: 'DOWN',
          latencyMs: null,
          detail: 'Unreachable',
        };
      }
    }),
  );
}

export async function triggerPaymentSettlement(
  bookingRef: string,
  amountCents: number,
  idempotencyKey: string,
  bypassGateway = true,
): Promise<PaymentIntentResult> {
  const base = bypassGateway ? ENDPOINTS.payment : ENDPOINTS.gateway;
  const started = performance.now();

  try {
    const res = await fetch(`${base}/api/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ bookingRef, amountCents, currency: 'USD' }),
      signal: AbortSignal.timeout(4000),
    });

    const latencyMs = Math.round(performance.now() - started);
    const raw = await res.text();
    let body: {
      paymentId?: string;
      status?: string;
      message?: string;
      error?: string;
    } = {};

    try {
      body = raw ? (JSON.parse(raw) as typeof body) : {};
    } catch {
      body = { message: raw || res.statusText };
    }

    if (!res.ok) {
      return {
        paymentId: '',
        bookingRef,
        amountCents,
        currency: 'USD',
        status: 'FAILED',
        latencyMs,
        error: body.message ?? body.error ?? `Payment failed (HTTP ${res.status})`,
      };
    }

    return {
      paymentId: body.paymentId ?? '',
      bookingRef,
      amountCents,
      currency: 'USD',
      status: 'SUCCEEDED',
      latencyMs,
    };
  } catch (err) {
    return {
      paymentId: '',
      bookingRef,
      amountCents,
      currency: 'USD',
      status: 'FAILED',
      latencyMs: Math.round(performance.now() - started),
      error: err instanceof Error ? err.message : 'Unable to reach payment-service',
    };
  }
}