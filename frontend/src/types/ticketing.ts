export type SeatStatus = 'AVAILABLE' | 'HELD' | 'CONFIRMED';
export type SeatTier = 'VIP' | 'ORCHESTRA' | 'BALCONY' | 'PREMIUM' | 'STANDARD';

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'CANCELLED';

export type PaymentStatus =
  | 'INITIATED'
  | 'PROCESSING'
  | 'REQUIRES_ACTION'
  | 'SUCCEEDED'
  | 'FAILED';

export type PaymentProvider = 'RAZORPAY' | 'STRIPE_MOCK' | 'CARD_TOKEN';

export type ServiceName =
  | 'GATEWAY'
  | 'BOOKING'
  | 'PAYMENT'
  | 'NOTIFICATION'
  | 'IDEMPOTENCY';

export interface Seat {
  id: number;
  showId: number;
  label: string;
  row: string;
  number: number;
  tier: SeatTier;
  priceCents: number;
  currency: string; // e.g. 'INR' or 'USD'
  status: SeatStatus;
  heldBy?: string;
  holdExpiresAt?: string; // ISO-8601
}

export interface CreateBookingRequest {
  showId: number;
  seatIds: number[];
  customerEmail: string;
  customerName?: string;
}

export interface BookingResponse {
  bookingId?: number;
  bookingRef: string;
  showId: number;
  seatIds: number[];
  status: BookingStatus;
  totalAmountCents: number;
  currency: string;
  holdExpiresAt: string; // ISO-8601
  message?: string;
}

export interface PaymentIntentRequest {
  bookingRef: string;
  provider: PaymentProvider;
  currency: string;
  customerEmail: string;
}

export interface PaymentIntentResponse {
  paymentId: string;
  bookingRef: string;
  provider: PaymentProvider;
  amountCents: number;
  currency: string;
  status: PaymentStatus;
  clientSecret?: string; // Stripe / client SDK
  orderId?: string; // Razorpay order_id
  checkoutKey?: string; // Razorpay public key id
  checkoutUrl?: string; // Hosted redirect fallback
  error?: string;
}

export interface ConfirmPaymentRequest {
  paymentId: string;
  provider: PaymentProvider;
  paymentMethodToken?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
}

export interface PaymentIntentResult {
  paymentId: string;
  bookingRef: string;
  amountCents: number;
  currency: string;
  status: PaymentStatus;
  latencyMs?: number;
  error?: string;
}

export interface ServiceHealth {
  id: string;
  name: string;
  role: string;
  port: number;
  status: 'UP' | 'DEGRADED' | 'DOWN';
  latencyMs: number | null;
  detail?: string;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  service: ServiceName;
  method: string;
  path: string;
  statusCode: number;
  latencyMs: number;
  note: string;
}