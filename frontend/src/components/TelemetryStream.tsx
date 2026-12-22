import { Terminal } from 'lucide-react';
import type { TelemetryEvent } from '../types/ticketing';

interface Props {
  events: TelemetryEvent[];
}

export function TelemetryStream({ events }: Props) {
  return (
    <section className="glass-panel rounded-3xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-white">Distributed Trace &amp; Outbox Log</h2>
        </div>
        <span className="font-mono text-[11px] text-slate-500">{events.length} events</span>
      </div>

      <div className="max-h-52 space-y-1.5 overflow-y-auto font-mono text-xs">
        {events.length === 0 ? (
          <p className="py-4 text-center text-slate-500">
            Reserve seats, replay an idempotency key, or trigger a 409 race to inspect live traces.
          </p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-500">{ev.timestamp}</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                  {ev.service}
                </span>
                <span className="text-slate-300">
                  {ev.method} {ev.path}
                </span>
                <span className="text-slate-500">— {ev.note}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={
                    ev.statusCode >= 200 && ev.statusCode < 300
                      ? 'text-emerald-400'
                      : ev.statusCode === 409
                        ? 'text-rose-400'
                        : 'text-amber-300'
                  }
                >
                  {ev.statusCode}
                </span>
                <span className="text-slate-500">{ev.latencyMs}ms</span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
