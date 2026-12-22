import { Activity, Cpu, RefreshCw, Server } from 'lucide-react';
import type { ServiceHealth } from '../types/ticketing';

interface Props {
  services: ServiceHealth[];
  loading: boolean;
  onRefresh: () => void;
  bypassGateway: boolean;
  onToggleBypass: () => void;
}

export function ServiceMeshBar({ services, loading, onRefresh, bypassGateway, onToggleBypass }: Props) {
  const upCount = services.filter((s) => s.status === 'UP' || s.status === 'DEGRADED').length;

  return (
    <section className="glass-panel rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-white">Microservices Mesh</h2>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                {upCount}/{services.length || 4} active
              </span>
            </div>
            <p className="text-xs text-slate-400">Live actuator probes across ports 8080–8083</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleBypass}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              bypassGateway
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-sky-400/40'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            {bypassGateway ? 'Direct :8081 Mode' : 'Gateway :8080 Mode'}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Probe Mesh
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {services.map((svc) => {
          const dotColor =
            svc.status === 'UP'
              ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]'
              : svc.status === 'DEGRADED'
                ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                : 'bg-rose-400';

          const badgeStyle =
            svc.status === 'UP'
              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
              : svc.status === 'DEGRADED'
                ? 'border-amber-500/25 bg-amber-500/10 text-amber-200'
                : 'border-rose-500/25 bg-rose-500/10 text-rose-300';

          return (
            <div
              key={svc.id}
              className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Server className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate text-xs font-semibold text-white">{svc.name}</span>
                  <span className="font-mono text-[11px] text-slate-500">:{svc.port}</span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                  {svc.detail ?? svc.role}
                </p>
              </div>
              <div className="ml-2 flex flex-col items-end gap-1">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                  {svc.status}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {svc.latencyMs !== null ? `${svc.latencyMs}ms` : '—'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
