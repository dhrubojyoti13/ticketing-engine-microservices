import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookingDrawer } from './components/BookingDrawer';
import { SeatMapGrid } from './components/SeatMapGrid';
import { ServiceMeshBar } from './components/ServiceMeshBar';
import { TelemetryStream } from './components/TelemetryStream';
import { createBooking, probeServiceMesh, triggerPaymentSettlement } from './services/api';
import type {
  BookingResponse,
  PaymentIntentResult,
  Seat,
  SeatTier,
  ServiceHealth,
  TelemetryEvent,
} from './types/ticketing';

const INITIAL_SEATS: Seat[] = Array.from({ length: 60 }, (_, idx) => {
  const row = String.fromCharCode(65 + Math.floor(idx / 10));
  const number = (idx % 10) + 1;
  const tier: SeatTier = idx < 20 ? 'VIP' : idx < 40 ? 'ORCHESTRA' : 'BALCONY';
  const priceCents = tier === 'VIP' ? 18000 : tier === 'ORCHESTRA' ? 12000 : 8500;
  return {
    id: idx + 1,
    showId: 1,
    label: `${row}${number}`,
    row,
    number,
    tier,
    priceCents,
    currency: 'USD',
    status: 'AVAILABLE',
  };
});

export function App() {
  const [seats, setSeats] = useState<Seat[]>(INITIAL_SEATS);
  const [selectedIds, setSelectedIds] = useState<number[]>([21, 22]);
  const [tierFilter, setTierFilter] = useState<'ALL' | SeatTier>('ALL');
  const [userId, setUserId] = useState('user-101');
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [bypassGateway, setBypassGateway] = useState(false);

  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [probing, setProbing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [settling, setSettling] = useState(false);

  const [lastResult, setLastResult] = useState<{
    status: number;
    latencyMs: number;
    source: string;
    data: BookingResponse;
  } | null>(null);
  const [lastPayment, setLastPayment] = useState<PaymentIntentResult | null>(null);
  const [events, setEvents] = useState<TelemetryEvent[]>([]);

  const pushEvent = useCallback((ev: Omit<TelemetryEvent, 'id' | 'timestamp'>) => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false });
    setEvents((prev) => [{ ...ev, id: crypto.randomUUID(), timestamp }, ...prev.slice(0, 49)]);
  }, []);

  const probe = useCallback(async () => {
    setProbing(true);
    const results = await probeServiceMesh();
    setServices(results);
    setProbing(false);
  }, []);

  useEffect(() => {
    probe();
  }, [probe]);

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedIds.includes(s.id)),
    [seats, selectedIds],
  );

  const metrics = useMemo(() => {
    const available = seats.filter((s) => s.status === 'AVAILABLE').length;
    const booked = seats.filter((s) => s.status !== 'AVAILABLE').length;
    const revenueCents = seats
      .filter((s) => s.status !== 'AVAILABLE')
      .reduce((sum, s) => sum + s.priceCents, 0);
    return { available, booked, revenueCents };
  }, [seats]);

  const handleToggleSeat = (seat: Seat) => {
    if (seat.status !== 'AVAILABLE') return;
    setSelectedIds((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id],
    );
  };

  const executeBooking = async (key: string, seatIdsOverride?: number[], noteLabel = 'Reserve') => {
    const targetSeats = seatIdsOverride ?? selectedIds;
    if (targetSeats.length === 0) return;

    setSubmitting(true);
    try {
      const res = await createBooking({
        showId: 1,
        seatIds: targetSeats,
        userId,
        idempotencyKey: key,
        bypassGateway,
      });

      setLastResult({
        status: res.status,
        latencyMs: res.latencyMs,
        source: res.source,
        data: res.data,
      });

      pushEvent({
        service: bypassGateway ? 'BOOKING' : 'GATEWAY',
        method: 'POST',
        path: '/api/bookings',
        statusCode: res.status,
        latencyMs: res.latencyMs,
        note: `${noteLabel} seats [${targetSeats.join(',')}] · key ${key.slice(0, 8)}`,
      });

      if (res.ok) {
        setSeats((prev) =>
          prev.map((s) =>
            targetSeats.includes(s.id) ? { ...s, status: 'BOOKED' as Seat['status'] } : s,
          ),
        );
        setSelectedIds((prev) => prev.filter((id) => !targetSeats.includes(id)));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error';
      setLastResult({
        status: 0,
        latencyMs: 0,
        source: bypassGateway ? 'BOOKING_DIRECT' : 'GATEWAY',
        data: { message } as unknown as BookingResponse,
      });
      pushEvent({
        service: bypassGateway ? 'BOOKING' : 'GATEWAY',
        method: 'POST',
        path: '/api/bookings',
        statusCode: 0,
        latencyMs: 0,
        note: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateConflict = async () => {
    const raceKey = crypto.randomUUID();
    const conflictSeat = selectedIds[0] ?? 1;
    await executeBooking(raceKey, [conflictSeat], '409 Race');
  };

  const handleSettlePayment = async () => {
    const bookingRef = lastResult?.data?.bookingRef;
    if (!bookingRef) return;
    setSettling(true);
    try {
      const amount = lastResult?.data?.totalAmountCents ?? 24000;
      const result = await triggerPaymentSettlement(bookingRef, amount, crypto.randomUUID());
      setLastPayment(result);
      pushEvent({
        service: 'PAYMENT',
        method: 'POST',
        path: '/api/payments',
        statusCode: 200,
        latencyMs: result.latencyMs ?? 0,
        note: `${result.status} · ${result.paymentId}`,
      });
    } finally {
      setSettling(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.16),transparent_55%),#060913] px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-medium tracking-[0.22em] text-sky-400 uppercase">
              AetherSeats · Microservices Ticketing Console
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Interstellar: Live Symphony
            </h1>
            <p className="text-sm text-slate-400">
              High-concurrency seat reservations, idempotency replay, 409 conflict checks, and saga settlement.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="glass-panel rounded-2xl px-4 py-2.5">
              <p className="text-[11px] text-slate-400">Available</p>
              <p className="font-mono text-lg font-bold text-emerald-300">{metrics.available}</p>
            </div>
            <div className="glass-panel rounded-2xl px-4 py-2.5">
              <p className="text-[11px] text-slate-400">Booked</p>
              <p className="font-mono text-lg font-bold text-rose-300">{metrics.booked}</p>
            </div>
            <div className="glass-panel rounded-2xl px-4 py-2.5">
              <p className="text-[11px] text-slate-400">Settled</p>
              <p className="font-mono text-lg font-bold text-sky-300">
                ${(metrics.revenueCents / 100).toFixed(0)}
              </p>
            </div>
          </div>
        </header>

        <ServiceMeshBar
          services={services}
          loading={probing}
          onRefresh={probe}
          bypassGateway={bypassGateway}
          onToggleBypass={() => setBypassGateway((v) => !v)}
        />

        <main className="grid gap-6 xl:grid-cols-[1fr_390px]">
          <SeatMapGrid
            seats={seats}
            selectedIds={selectedIds}
            tierFilter={tierFilter}
            onTierFilterChange={setTierFilter}
            onToggleSeat={handleToggleSeat}
          />
          <BookingDrawer
            selectedSeats={selectedSeats}
            userId={userId}
            onUserIdChange={setUserId}
            idempotencyKey={idempotencyKey}
            onRegenerateKey={() => setIdempotencyKey(crypto.randomUUID())}
            onReserve={() => executeBooking(idempotencyKey, undefined, 'Reserve')}
            onReplay={() => executeBooking(idempotencyKey, undefined, 'Idempotency Replay')}
            onSimulateConflict={handleSimulateConflict}
            onSettlePayment={handleSettlePayment}
            submitting={submitting}
            settling={settling}
            lastResult={lastResult}
            lastPayment={lastPayment}
          />
        </main>

        <TelemetryStream events={events} />
      </div>
    </div>
  );
}

export default App;