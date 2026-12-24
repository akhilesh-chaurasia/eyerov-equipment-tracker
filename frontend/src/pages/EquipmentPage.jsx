import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteEquipment, getStats, listEquipment, updateEquipment } from '../api/equipmentApi';
import { message } from '../api/axiosClient';
import { useLive } from '../context/SocketContext';
import { formatDate } from '../utils/formatDate';
import { STATUS } from '../utils/statusConfig';
import Modal from '../components/equipment/Modal';
import EquipmentFormModal from '../components/equipment/EquipmentFormModal';

const EMPTY = { search: '', type: '', status: '' };
const COLUMNS = { name: 'Name', type: 'Type', status: 'Status', updatedAt: 'Last Updated' };

export default function EquipmentPage() {
  const { version, refresh, highlightedId } = useLive();
  const [filters, setFilters] = useState(EMPTY);
  const [query, setQuery] = useState({ ...EMPTY, page: 1, sortBy: 'updatedAt', sortOrder: 'desc' });
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(); // undefined: closed, null: new
  const [removing, setRemoving] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // Debounce typing before it becomes a request.
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setQuery((q) =>
          Object.keys(EMPTY).every((k) => q[k] === filters[k]) ? q : { ...q, ...filters, page: 1 },
        ),
      300,
    );
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    let stale = false;
    getStats()
      .then((s) => !stale && setStats(s))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [version]);

  useEffect(() => {
    let stale = false;
    const params = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== ''));
    listEquipment(params)
      .then((res) => {
        if (stale) return;
        setError('');
        const last = Math.max(res.meta.totalPages, 1);
        if (query.page > last) setQuery({ ...query, page: last });
        else setResult(res);
      })
      .catch((e) => !stale && setError(message(e)));
    return () => {
      stale = true;
    };
  }, [query, version]);

  const act = async (id, request, done) => {
    setBusyId(id);
    try {
      await request();
      done?.();
      refresh();
    } catch (e) {
      toast.error(message(e));
    }
    setBusyId(null);
  };

  const sort = (key) =>
    setQuery({
      ...query,
      sortBy: key,
      sortOrder: query.sortBy === key && query.sortOrder === 'asc' ? 'desc' : 'asc',
    });

  const filtered = Object.values(filters).some(Boolean);

  const statusSelect = (item) => {
    const cfg = STATUS[item.status];
    return (
      <div className="relative inline-flex items-center">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-2.5 size-1.5 rounded-full ${cfg.dot}`}
        />
        <select
          aria-label={`Status of ${item.name}`}
          disabled={busyId === item._id}
          value={item.status}
          className={`cursor-pointer rounded-full border py-1 pr-3 pl-6 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500/35 disabled:cursor-not-allowed disabled:opacity-60 ${cfg.style}`}
          onChange={(e) =>
            act(
              item._id,
              () => updateEquipment(item._id, { status: e.target.value }),
              () => toast.success('Status updated', { id: item._id }),
            )
          }
        >
          {Object.entries(STATUS).map(([v, s]) => (
            <option key={v} value={v}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    );
  };

  const actions = (item) => (
    <div className="flex items-center gap-1.5">
      <button
        className="btn-ghost p-2"
        disabled={busyId === item._id}
        aria-label={`Edit ${item.name}`}
        title="Edit"
        onClick={() => setEditing(item)}
      >
        <Pencil size={15} />
      </button>
      <button
        className="btn-ghost p-2 text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300"
        disabled={busyId === item._id}
        aria-label={`Delete ${item.name}`}
        title="Delete"
        onClick={() => setRemoving(item)}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Equipment Management</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track assets that are available, deployed, in maintenance, or offline.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setEditing(null)}>
          <Plus size={16} /> Add Equipment
        </button>
      </div>

      {/* Quick status filter tabs using real /equipment/stats counts */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilters({ ...filters, status: '' })}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            filters.status === ''
              ? 'border-blue-500/60 bg-gradient-to-r from-blue-600/90 to-cyan-600/80 text-white shadow-sm'
              : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
          }`}
        >
          All
          {stats && <span className="rounded-full bg-black/25 px-1.5 py-px tabular-nums">{stats.total}</span>}
        </button>
        {Object.entries(STATUS).map(([key, cfg]) => {
          const active = filters.status === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilters({ ...filters, status: active ? '' : key })}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                active
                  ? cfg.style
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              <span className={`size-1.5 rounded-full ${cfg.dot}`} />
              {cfg.label}
              {stats && (
                <span className="rounded-full bg-black/25 px-1.5 py-px tabular-nums">
                  {stats[key] ?? 0}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search & filter bar */}
      <div className="card mb-5 grid gap-3 p-3.5 sm:grid-cols-[2fr_1fr_1fr_auto]">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
          <input
            className="field pl-9"
            aria-label="Search name or type"
            placeholder="Search equipment name or type…"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <input
          className="field"
          aria-label="Filter by exact type"
          placeholder="Exact type (e.g. ROV)"
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        />
        <select
          className="field"
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([v, s]) => (
            <option key={v} value={v}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn-ghost" disabled={!filtered} onClick={() => setFilters(EMPTY)}>
          <RotateCcw size={14} /> Reset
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

      {!result && !error && (
        <div aria-label="Loading" className="h-72 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
      )}

      {result?.data.length === 0 && (
        <div className="card border-dashed border-slate-700 p-12 text-center">
          <div className="mx-auto mb-3 grid size-11 place-items-center rounded-xl border border-slate-700 bg-slate-800/70 text-slate-400">
            <Boxes size={20} />
          </div>
          <p className="mb-4 text-sm text-slate-300">
            {filtered ? 'No equipment matches these filters.' : 'No equipment tracked yet.'}
          </p>
          <button
            className="btn-primary"
            onClick={() => (filtered ? setFilters(EMPTY) : setEditing(null))}
          >
            {filtered ? 'Clear filters' : 'Add equipment'}
          </button>
        </div>
      )}

      {result?.data.length > 0 && (
        <>
          <div className="card hidden overflow-hidden md:block">
            <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-3">
              <p className="text-xs font-medium text-slate-400">
                Showing <span className="font-semibold text-white">{result.data.length}</span> of{' '}
                <span className="font-semibold text-white">{result.meta.total}</span> items
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-950/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    {Object.entries(COLUMNS).map(([key, label]) => (
                      <th
                        key={key}
                        className="px-5 py-3.5"
                        aria-sort={query.sortBy === key ? `${query.sortOrder}ending` : 'none'}
                      >
                        <button
                          className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-white"
                          onClick={() => sort(key)}
                        >
                          {label}
                          {query.sortBy === key ? (
                            <span className="text-cyan-400">{query.sortOrder === 'asc' ? '↑' : '↓'}</span>
                          ) : (
                            <span className="text-slate-600" aria-hidden="true">
                              ↕
                            </span>
                          )}
                        </button>
                      </th>
                    ))}
                    <th className="px-5 py-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {result.data.map((item) => (
                    <tr
                      key={item._id}
                      className={`transition-colors duration-500 hover:bg-slate-800/40 ${
                        highlightedId === item._id ? 'bg-cyan-500/15' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5 font-medium break-all">
                        <Link
                          className="text-slate-100 transition hover:text-cyan-300"
                          to={`/equipment/${item._id}`}
                        >
                          {item.name}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 break-all">
                        <span className="rounded-md border border-slate-700/70 bg-slate-950/60 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                          {item.type}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">{statusSelect(item)}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-400 tabular-nums">
                        {formatDate(item.updatedAt)}
                      </td>
                      <td className="px-5 py-3.5">{actions(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <ul className="space-y-3 md:hidden">
            {result.data.map((item) => (
              <li
                key={item._id}
                className={`card space-y-3 p-4 transition-colors duration-500 ${
                  highlightedId === item._id ? 'border-cyan-500/50 bg-cyan-500/12' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      className="block truncate font-medium text-white hover:text-cyan-300"
                      to={`/equipment/${item._id}`}
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {item.type} • {formatDate(item.updatedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  {statusSelect(item)}
                  {actions(item)}
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center justify-between gap-3 text-sm">
            <p className="text-xs text-slate-400">
              Page <span className="font-semibold text-white">{result.meta.page}</span> of{' '}
              <span className="font-semibold text-white">{result.meta.totalPages}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                className="btn-ghost py-1.5"
                disabled={query.page <= 1}
                onClick={() => setQuery({ ...query, page: query.page - 1 })}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <button
                className="btn-ghost py-1.5"
                disabled={query.page >= result.meta.totalPages}
                onClick={() => setQuery({ ...query, page: query.page + 1 })}
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </>
      )}

      {editing !== undefined && (
        <EquipmentFormModal item={editing} onClose={() => setEditing(undefined)} onSaved={refresh} />
      )}

      {removing && (
        <Modal title="Delete Equipment?" onClose={() => setRemoving(null)}>
          <p className="mb-5 text-sm text-slate-300 break-all">
            <span className="font-semibold text-white">{removing.name}</span> will be permanently removed
            from the tracker.
          </p>
          <div className="flex justify-end gap-2.5">
            <button className="btn-ghost" onClick={() => setRemoving(null)}>
              Cancel
            </button>
            <button
              className="btn-danger"
              disabled={busyId === removing._id}
              onClick={() =>
                act(
                  removing._id,
                  () => deleteEquipment(removing._id),
                  () => {
                    toast.success('Equipment deleted');
                    setRemoving(null);
                  },
                )
              }
            >
              {busyId === removing._id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
