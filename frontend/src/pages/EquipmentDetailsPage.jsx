import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Boxes, Calendar, Clock, Hash, Pencil, Trash2 } from 'lucide-react';
import { deleteEquipment, getEquipment, updateEquipment } from '../api/equipmentApi';
import { message } from '../api/axiosClient';
import { useLive } from '../context/SocketContext';
import { formatDate } from '../utils/formatDate';
import { STATUS } from '../utils/statusConfig';
import Modal from '../components/equipment/Modal';
import EquipmentFormModal from '../components/equipment/EquipmentFormModal';

export default function EquipmentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { version, refresh, highlightedId } = useLive();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let stale = false;
    getEquipment(id)
      .then((d) => {
        if (!stale) {
          setItem(d);
          setError('');
        }
      })
      .catch((e) => {
        if (!stale) {
          setError(message(e));
          if (e.response?.status === 404) setItem(null);
        }
      });
    return () => {
      stale = true;
    };
  }, [id, version]);

  const act = async (request, done) => {
    setBusy(true);
    try {
      await request();
      if (done) done();
      else {
        toast.success('Status updated', { id });
        refresh();
      }
    } catch (e) {
      toast.error(message(e));
    }
    setBusy(false);
  };

  const cfg = item ? STATUS[item.status] : null;

  return (
    <>
      <Link
        className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400 transition hover:text-cyan-300"
        to="/equipment"
      >
        <ArrowLeft size={16} /> Back to equipment
      </Link>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-300"
        >
          <span>{error}</span>
          <button className="btn-ghost py-1.5 text-xs" onClick={refresh}>
            Retry
          </button>
        </div>
      )}

      {!item && !error && (
        <div aria-label="Loading" className="mt-4 h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
      )}

      {item && cfg && (
        <section
          className={`card mt-4 p-6 transition-colors duration-500 ${
            highlightedId === item._id ? 'border-cyan-500/50 ring-1 ring-cyan-500/30' : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-blue-500/30 bg-blue-500/15 text-cyan-300">
                <Boxes size={24} />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight text-white break-all">
                  {item.name}
                </h1>
                <p className="mt-1 text-sm text-slate-400">{item.type}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-ghost" onClick={() => setDialog('edit')}>
                <Pencil size={15} /> Edit
              </button>
              <button
                className="btn-ghost text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300"
                onClick={() => setDialog('delete')}
              >
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                Status
              </dt>
              <dd>
                <div className="relative inline-flex items-center">
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-2.5 size-1.5 rounded-full ${cfg.dot}`}
                  />
                  <select
                    aria-label="Status"
                    disabled={busy}
                    className={`cursor-pointer rounded-full border py-1 pr-3 pl-6 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/35 disabled:opacity-60 ${cfg.style}`}
                    value={item.status}
                    onChange={(e) => act(() => updateEquipment(id, { status: e.target.value }))}
                  >
                    {Object.entries(STATUS).map(([v, s]) => (
                      <option key={v} value={v}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </dd>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                <Hash size={13} /> Asset ID
              </dt>
              <dd className="truncate font-mono text-xs text-slate-200">{item._id}</dd>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                <Calendar size={13} /> Created
              </dt>
              <dd className="text-sm text-slate-200 tabular-nums">{formatDate(item.createdAt)}</dd>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <dt className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                <Clock size={13} /> Last Updated
              </dt>
              <dd className="text-sm text-slate-200 tabular-nums">{formatDate(item.updatedAt)}</dd>
            </div>
          </dl>
        </section>
      )}

      {item && dialog === 'edit' && (
        <EquipmentFormModal item={item} onClose={() => setDialog('')} onSaved={refresh} />
      )}

      {item && dialog === 'delete' && (
        <Modal title="Delete Equipment?" onClose={() => setDialog('')}>
          <p className="mb-5 text-sm text-slate-300 break-all">
            <span className="font-semibold text-white">{item.name}</span> will be permanently removed
            from the tracker.
          </p>
          <div className="flex justify-end gap-2.5">
            <button className="btn-ghost" onClick={() => setDialog('')}>
              Cancel
            </button>
            <button
              className="btn-danger"
              disabled={busy}
              onClick={() =>
                act(
                  () => deleteEquipment(id),
                  () => {
                    toast.success('Equipment deleted');
                    refresh();
                    navigate('/equipment');
                  },
                )
              }
            >
              {busy ? 'Deleting…' : 'Confirm delete'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
