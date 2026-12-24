import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Plus,
  Radio,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { getStats, listEquipment } from '../api/equipmentApi';
import { message } from '../api/axiosClient';
import { useLive } from '../context/SocketContext';
import { formatDate } from '../utils/formatDate';
import { STATUS } from '../utils/statusConfig';
import EquipmentFormModal from '../components/equipment/EquipmentFormModal';

const KPI_META = {
  total: { label: 'Total Equipment', icon: Boxes, accent: 'border-t-blue-500', iconColor: 'text-blue-400 bg-blue-500/12 border-blue-500/25' },
  available: { label: 'Available', icon: CheckCircle2, accent: 'border-t-emerald-400', iconColor: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25' },
  in_use: { label: 'In Use', icon: Radio, accent: 'border-t-sky-400', iconColor: 'text-sky-400 bg-sky-500/12 border-sky-500/25' },
  maintenance: { label: 'Maintenance', icon: Wrench, accent: 'border-t-amber-400', iconColor: 'text-amber-400 bg-amber-500/12 border-amber-500/25' },
  offline: { label: 'Offline', icon: WifiOff, accent: 'border-t-slate-400', iconColor: 'text-slate-300 bg-slate-500/15 border-slate-500/30' },
};

function DonutGauge({ stats }) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const total = stats.total || 0;
  const readyCount = (stats.available || 0) + (stats.in_use || 0);
  const readyPct = total > 0 ? Math.round((readyCount / total) * 100) : 0;

  let cumulativeOffset = 0;
  const segments = Object.entries(STATUS).map(([key, cfg]) => {
    const value = stats[key] || 0;
    const length = total > 0 ? (value / total) * circumference : 0;
    const segment = { key, stroke: cfg.stroke, length, offset: cumulativeOffset };
    cumulativeOffset += length;
    return segment;
  });

  return (
    <div className="relative grid size-36 shrink-0 place-items-center">
      <svg viewBox="0 0 140 140" className="size-36 -rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#1e293b" strokeWidth="14" />
        {segments.map(
          (seg) =>
            seg.length > 0 && (
              <circle
                key={seg.key}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.stroke}
                strokeWidth="14"
                strokeDasharray={`${seg.length} ${circumference}`}
                strokeDashoffset={-seg.offset}
                className="transition-all duration-500"
              />
            ),
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tracking-tight text-white tabular-nums">{readyPct}%</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
          Operational
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { version, refresh, highlightedId } = useLive();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let stale = false;
    Promise.all([getStats(), listEquipment({ limit: 5, sortBy: 'updatedAt' })])
      .then(([stats, recent]) => {
        if (!stale) {
          setData({ stats, recent: recent.data });
          setError('');
        }
      })
      .catch((e) => !stale && setError(message(e)));
    return () => {
      stale = true;
    };
  }, [version]);

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Live status overview across your equipment inventory.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> Add Equipment
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-300"
        >
          <span>{error}</span>
          <button className="btn-ghost py-1.5 text-xs" onClick={refresh}>
            Retry
          </button>
        </div>
      )}

      {!data && !error && (
        <div aria-label="Loading" className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
            <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
          </div>
        </div>
      )}

      {data && (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {['total', ...Object.keys(STATUS)].map((key) => {
              const meta = KPI_META[key];
              const Icon = meta.icon;
              const value = data.stats[key] ?? 0;
              const pct = data.stats.total > 0 ? Math.round((value / data.stats.total) * 100) : 0;

              return (
                <div
                  key={key}
                  className={`card border-t-2 ${meta.accent} p-4 transition hover:border-slate-700`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <dt className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      {meta.label}
                    </dt>
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg border ${meta.iconColor}`}>
                      <Icon size={16} />
                    </span>
                  </div>
                  <dd className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="text-3xl font-bold tracking-tight text-white tabular-nums">
                      {value}
                    </span>
                    <span className="rounded-full border border-slate-700/70 bg-slate-950/60 px-2 py-0.5 text-[11px] font-medium text-slate-300 tabular-nums">
                      {key === 'total' ? '100%' : `${pct}%`}
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">Status Distribution</h2>
                  <p className="text-xs text-slate-400">Available + In Use counts as operational</p>
                </div>
                <Activity size={18} className="text-cyan-400" />
              </div>

              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <DonutGauge stats={data.stats} />
                <div className="w-full flex-1 space-y-3.5">
                  {Object.entries(STATUS).map(([key, cfg]) => {
                    const count = data.stats[key] ?? 0;
                    const pct = data.stats.total > 0 ? Math.round((count / data.stats.total) * 100) : 0;
                    return (
                      <div key={key}>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-200">
                            <span className={`size-2 rounded-full ${cfg.dot}`} />
                            {cfg.label}
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            <span className="font-semibold text-white">{count}</span> ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${cfg.bar} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="card flex flex-col p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-white">Recently Updated</h2>
                  <p className="text-xs text-slate-400">Latest changes synced across open tabs</p>
                </div>
                <Link
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
                  to="/equipment"
                >
                  View all <ArrowRight size={14} />
                </Link>
              </div>

              {data.recent.length === 0 ? (
                <div className="grid flex-1 place-items-center rounded-lg border border-dashed border-slate-800 p-8 text-center">
                  <p className="text-sm text-slate-400">No equipment tracked yet.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-800/80">
                  {data.recent.map((item) => {
                    const cfg = STATUS[item.status];
                    return (
                      <li
                        key={item._id}
                        className={`flex items-center justify-between gap-3 rounded-lg px-2 py-3 text-sm transition-colors duration-500 hover:bg-slate-800/40 ${
                          highlightedId === item._id ? 'bg-cyan-500/15 ring-1 ring-cyan-500/35' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <Link
                            className="block truncate font-medium text-slate-100 hover:text-cyan-300"
                            to={`/equipment/${item._id}`}
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {item.type} • {formatDate(item.updatedAt)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.style}`}
                        >
                          <span className={`size-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      {adding && <EquipmentFormModal onClose={() => setAdding(false)} onSaved={refresh} />}
    </>
  );
}
