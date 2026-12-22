import type {
  BookingResponse,
  ConfirmPaymentRequest,
  CreateBookingRequest,
  PaymentIntentRequest,
  PaymentIntentResponse,
  Seat,
  SeatStatus,
  ServiceHealth,
} from '../types/ticketing';

const BASE_URL = (
  (import.meta as ImportMeta & { env: { VITE_API_BASE_URL?: string } }).env.VITE_API_BASE_URL ??
  'http://localhost:8080'
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function normalizeSeatStatus(raw: string): SeatStatus {
  switch (raw.toUpperCase()) {
    case 'AVAILABLE':
      return 'AVAILABLE';
    case 'BOOKED':
    case 'CONFIRMED':
      return 'CONFIRMED';
    default:
      return 'HELD';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let code: string | undefined;
    try {
      const body = (await res.json()) as { message?: string; error?: string; code?: string };
      message = body.message ?? body.error ?? message;
      code = body.code;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(res.status, message, code);
  }

  return res.json() as Promise<T>;
}

export async function fetchShowSeats(showId: number): Promise<Seat[]> {
  const rows = await request<Array<Omit<Seat, 'status'> & { status: string }>>(
    `/api/bookings/shows/${showId}/seats`
  );
  return rows.map((row) => ({
    ...row,
    status: normalizeSeatStatus(row.status),
  }));
}

export function createBookingHold(
  payload: CreateBookingRequest,
  idempotencyKey: string
): Promise<BookingResponse> {
  return request<BookingResponse>('/api/bookings', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
}

export function getBooking(bookingRef: string): Promise<BookingResponse> {
  return request<BookingResponse>(`/api/bookings/${encodeURIComponent(bookingRef)}`);
}

export function createPaymentIntent(
  payload: PaymentIntentRequest,
  idempotencyKey: string
): Promise<PaymentIntentResponse> {
  return request<PaymentIntentResponse>('/api/payments/intents', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  });
}

export function confirmPayment(
  payload: ConfirmPaymentRequest,
  idempotencyKey: string
): Promise<PaymentIntentResponse> {
  return request<PaymentIntentResponse>(
    `/api/payments/${encodeURIComponent(payload.paymentId)}/confirm`,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
    }
  );
}

export function getPaymentStatus(paymentId: string): Promise<PaymentIntentResponse> {
  return request<PaymentIntentResponse>(`/api/payments/${encodeURIComponent(paymentId)}`);
}

export function fetchServiceHealth(): Promise<ServiceHealth[]> {
  return request<ServiceHealth[]>('/api/health/services');
}