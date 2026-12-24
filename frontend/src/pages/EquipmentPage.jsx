import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { listEquipment, updateEquipment, deleteEquipment } from '../api/equipmentApi';
import { message } from '../api/axiosClient';
import { useLive } from '../context/SocketContext';
import { formatDate } from '../utils/formatDate';
import { STATUS } from '../utils/statusConfig';
import Modal from '../components/equipment/Modal';
import EquipmentFormModal from '../components/equipment/EquipmentFormModal';

const EMPTY = { search: '', type: '', status: '' };
const COLUMNS = { name: 'Name', type: 'Type', status: 'Status', updatedAt: 'Last updated' };

export default function EquipmentPage() {
  const { version, refresh, highlightedId } = useLive();
  const [filters, setFilters] = useState(EMPTY);
  const [query, setQuery] = useState({ ...EMPTY, page: 1, sortBy: 'updatedAt', sortOrder: 'desc' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(); // undefined: closed, null: new
  const [removing, setRemoving] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // Debounce typing before it becomes a request.
  useEffect(() => {
    const timer = setTimeout(() => setQuery((q) =>
      Object.keys(EMPTY).every((k) => q[k] === filters[k]) ? q : { ...q, ...filters, page: 1 }), 300);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    let stale = false;
    const params = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== ''));
    listEquipment(params).then((res) => {
      if (stale) return;
      setError('');
      const last = Math.max(res.meta.totalPages, 1);
      if (query.page > last) setQuery({ ...query, page: last });
      else setResult(res);
    }).catch((e) => !stale && setError(message(e)));
    return () => { stale = true; };
  }, [query, version]);

  const act = async (id, request, done) => {
    setBusyId(id);
    try { await request(); done?.(); refresh(); }
    catch (e) { toast.error(message(e)); }
    setBusyId(null);
  };
  const sort = (key) => setQuery({ ...query, sortBy: key, sortOrder: query.sortBy === key && query.sortOrder === 'asc' ? 'desc' : 'asc' });
  const filtered = Object.values(filters).some(Boolean);
  const input = (key, label) => (
    <input className="field" aria-label={label} placeholder={label} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />
  );
  const statusSelect = (item) => (
    <select aria-label={`Status of ${item.name}`} disabled={busyId === item._id} value={item.status}
      className={`rounded-full border px-3 py-1 text-sm font-medium disabled:opacity-60 ${STATUS[item.status].style}`}
      onChange={(e) => act(item._id, () => updateEquipment(item._id, { status: e.target.value }), () => toast.success('Status updated', { id: item._id }))}>
      {Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
    </select>
  );
  const actions = (item) => (
    <div className="flex gap-2">
      <button className="btn-ghost" disabled={busyId === item._id} aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)}><Pencil size={16} /></button>
      <button className="btn-ghost text-red-700" disabled={busyId === item._id} aria-label={`Delete ${item.name}`} onClick={() => setRemoving(item)}><Trash2 size={16} /></button>
    </div>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Equipment</h1>
          <p className="text-sm text-slate-600">Track what is ready, deployed or being serviced.</p>
        </div>
        <button className="btn-primary" onClick={() => setEditing(null)}><Plus size={16} /> Add equipment</button>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]">
        {input('search', 'Search name or type')}
        {input('type', 'Filter by exact type')}
        <select className="field" aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
        </select>
        <button className="btn-ghost" disabled={!filtered} onClick={() => setFilters(EMPTY)}>Reset</button>
      </div>

      {error && (
        <div role="alert" className="mb-4 flex items-center justify-between rounded-md bg-red-50 p-4 text-sm text-red-800">
          {error}<button className="btn-ghost" onClick={refresh}>Retry</button>
        </div>
      )}
      {!result && !error && <div aria-label="Loading" className="h-64 animate-pulse rounded-lg bg-slate-200" />}
      {result?.data.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="mb-3">{filtered ? 'No equipment matches these filters.' : 'No equipment yet.'}</p>
          <button className="btn-primary" onClick={() => (filtered ? setFilters(EMPTY) : setEditing(null))}>{filtered ? 'Clear filters' : 'Add equipment'}</button>
        </div>
      )}

      {result?.data.length > 0 && (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {Object.entries(COLUMNS).map(([key, label]) => (
                    <th key={key} className="px-4 py-3" aria-sort={query.sortBy === key ? `${query.sortOrder}ending` : 'none'}>
                      <button className="inline-flex items-center gap-1 hover:text-slate-900" onClick={() => sort(key)}>
                        {label}
                        {query.sortBy === key
                          ? <span>{query.sortOrder === 'asc' ? '↑' : '↓'}</span>
                          : <span className="text-slate-300" aria-hidden="true">↕</span>}
                      </button>
                    </th>
                  ))}
                  <th className="px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((item) => (
                  <tr key={item._id} className={`border-t border-slate-100 transition-colors duration-500 ${highlightedId === item._id ? 'bg-blue-50' : ''}`}>
                    <td className="px-4 py-3 font-medium break-all"><Link className="text-blue-700 hover:underline" to={`/equipment/${item._id}`}>{item.name}</Link></td>
                    <td className="px-4 break-all">{item.type}</td>
                    <td className="px-4">{statusSelect(item)}</td>
                    <td className="px-4 text-slate-600">{formatDate(item.updatedAt)}</td>
                    <td className="px-4">{actions(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {result.data.map((item) => (
              <li key={item._id} className={`space-y-3 rounded-lg border border-slate-200 p-4 transition-colors duration-500 ${highlightedId === item._id ? 'bg-blue-50 border-blue-300' : 'bg-white'}`}>
                <p className="font-medium break-all"><Link className="text-blue-700" to={`/equipment/${item._id}`}>{item.name}</Link><span className="block text-sm font-normal text-slate-600">{item.type}</span></p>
                <div className="flex items-center justify-between">{statusSelect(item)}{actions(item)}</div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-end gap-3 text-sm">
            <button className="btn-ghost" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
            <span>Page {result.meta.page} of {result.meta.totalPages}</span>
            <button className="btn-ghost" disabled={query.page >= result.meta.totalPages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
          </div>
        </>
      )}

      {editing !== undefined && <EquipmentFormModal item={editing} onClose={() => setEditing(undefined)} onSaved={refresh} />}
      {removing && (
        <Modal title="Delete equipment?" onClose={() => setRemoving(null)}>
          <p className="mb-4 text-sm break-all">{removing.name} will be permanently removed.</p>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setRemoving(null)}>Cancel</button>
            <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={busyId === removing._id}
              onClick={() => act(removing._id, () => deleteEquipment(removing._id), () => { toast.success('Equipment deleted'); setRemoving(null); })}>
              {busyId === removing._id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
