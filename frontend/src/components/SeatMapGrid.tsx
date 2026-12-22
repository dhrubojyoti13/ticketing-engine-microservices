import { Sparkles } from 'lucide-react';
import type { Seat, SeatTier } from '../types/ticketing';

interface Props {
  seats: Seat[];
  selectedIds: number[];
  tierFilter: 'ALL' | SeatTier;
  onTierFilterChange: (tier: 'ALL' | SeatTier) => void;
  onToggleSeat: (seat: Seat) => void;
}

export function SeatMapGrid({
  seats,
  selectedIds,
  tierFilter,
  onTierFilterChange,
  onToggleSeat,
}: Props) {
  const tiers: Array<'ALL' | SeatTier> = ['ALL', 'VIP', 'ORCHESTRA', 'BALCONY'];

  return (
    <section className="glass-panel rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Interactive Auditorium Map</h2>
          <p className="text-xs text-slate-400">
            60 seats seeded for <span className="text-slate-200">Interstellar: Live Symphony</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          {tiers.map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => onTierFilterChange(tier)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                tierFilter === tier
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-6 overflow-hidden rounded-2xl border border-sky-400/20 bg-slate-950/80 py-3.5 text-center">
        <div className="stage-glow pointer-events-none absolute inset-0" />
        <div className="relative flex items-center justify-center gap-2 text-xs font-semibold tracking-[0.28em] text-sky-200 uppercase">
          <Sparkles className="h-3.5 w-3.5 text-sky-400" />
          Symphony Stage &amp; Acoustic Array
        </div>
      </div>

      <div className="mt-6 grid grid-cols-5 gap-2.5 sm:grid-cols-10">
        {seats.map((seat) => {
          const dimmed = tierFilter !== 'ALL' && seat.tier !== tierFilter;
          const isSelected = selectedIds.includes(seat.id);
          const isBooked = seat.status === 'BOOKED';
          const isHeld = seat.status === 'HELD';

          let classes =
            'border-slate-700/80 bg-slate-900/75 text-slate-200 hover:border-sky-400/70 hover:bg-sky-500/10';
          if (isBooked) {
            classes = 'cursor-not-allowed border-rose-500/35 bg-rose-950/50 text-rose-300/75';
          } else if (isHeld) {
            classes = 'border-amber-500/40 bg-amber-950/40 text-amber-200';
          } else if (isSelected) {
            classes =
              'border-sky-400 bg-sky-500/25 text-white ring-2 ring-sky-400/45 shadow-[0_0_20px_rgba(56,189,248,0.25)]';
          }

          return (
            <button
              key={seat.id}
              type="button"
              disabled={isBooked}
              onClick={() => onToggleSeat(seat)}
              title={`${seat.label} · ${seat.tier} · $${(seat.priceCents / 100).toFixed(0)} · ${seat.status}`}
              className={`group relative flex flex-col items-center justify-center rounded-xl border py-2.5 transition ${classes} ${
                dimmed ? 'opacity-25' : 'opacity-100'
              }`}
            >
              <span className="font-mono text-xs font-semibold">{seat.label}</span>
              <span className="text-[9px] tracking-wider text-slate-400 uppercase">
                ${seat.priceCents / 100}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-slate-700" /> Available
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-sky-400/80" /> Selected
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-amber-500/70" /> Held
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded bg-rose-500/70" /> Booked / 409
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">VIP A–B · ORCH C–D · BALC E–F</span>
      </div>
    </section>
  );
}
