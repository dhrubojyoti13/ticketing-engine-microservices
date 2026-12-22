import React from 'react';
import type { TelemetryEvent } from '../types/ticketing';

export const TelemetryFeed: React.FC<{ events: TelemetryEvent[] }> = ({ events }) => (
  <aside className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-slate-200">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Saga & Gateway Telemetry
      </h3>
      <span className="text-xs font-mono text-slate-500">{events.length} events</span>
    </div>
    {events.length === 0 ? (
      <p className="text-xs text-slate-500">No requests recorded yet.</p>
    ) : (
      <ul className="max-h-72 space-y-2 overflow-y-auto text-xs font-mono">
        {events.map((ev) => (
          <li
            key={ev.id}
            className="rounded border border-slate-800/80 bg-slate-900/60 p-2 leading-relaxed"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-indigo-300">[{ev.service}]</span>
              <span className={ev.statusCode >= 400 ? 'text-rose-400' : 'text-emerald-400'}>
                {ev.method} {ev.statusCode} · {ev.latencyMs}ms
              </span>
            </div>
            <div className="truncate text-slate-400">{ev.path}</div>
            <div className="text-slate-300">{ev.note}</div>
          </li>
        ))}
      </ul>
    )}
  </aside>
);