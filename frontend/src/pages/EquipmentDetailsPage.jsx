import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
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
  const { version, refresh } = useLive();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let stale = false;
    getEquipment(id)
      .then((d) => { if (!stale) { setItem(d); setError(''); } })
      .catch((e) => { if (!stale) { setError(message(e)); if (e.response?.status === 404) setItem(null); } });
    return () => { stale = true; };
  }, [id, version]);

  const act = async (request, done) => {
    setBusy(true);
    try { await request(); if (done) done(); else { toast.success('Status updated', { id }); refresh(); } }
    catch (e) { toast.error(message(e)); }
    setBusy(false);
  };

  return (
    <>
      <Link className="text-sm text-blue-700 underline" to="/equipment">← Back to equipment</Link>
      {error && <p role="alert" className="mt-4 text-red-800">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
      {!item && !error && <p className="mt-4">Loading…</p>}
      {item && (
        <section className="mt-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="mb-4 text-2xl font-semibold break-all">{item.name}</h1>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-600">Type</dt><dd className="break-all">{item.type}</dd></div>
            <div><dt className="text-slate-600">Status</dt>
              <dd><select aria-label="Status" disabled={busy} className={`rounded-full border px-3 py-1 disabled:opacity-60 ${STATUS[item.status].style}`} value={item.status}
                onChange={(e) => act(() => updateEquipment(id, { status: e.target.value }))}>
                {Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
              </select></dd></div>
            <div><dt className="text-slate-600">Created</dt><dd>{formatDate(item.createdAt)}</dd></div>
            <div><dt className="text-slate-600">Last updated</dt><dd>{formatDate(item.updatedAt)}</dd></div>
          </dl>
          <div className="mt-6 flex gap-2">
            <button className="btn-primary" onClick={() => setDialog('edit')}>Edit</button>
            <button className="btn-ghost text-red-700" onClick={() => setDialog('delete')}>Delete</button>
          </div>
        </section>
      )}
      {item && dialog === 'edit' && <EquipmentFormModal item={item} onClose={() => setDialog('')} onSaved={refresh} />}
      {item && dialog === 'delete' && (
        <Modal title="Delete equipment?" onClose={() => setDialog('')}>
          <p className="mb-4 text-sm break-all">{item.name} will be permanently removed.</p>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setDialog('')}>Cancel</button>
            <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={busy} onClick={() => act(() => deleteEquipment(id), () => { toast.success('Equipment deleted'); refresh(); navigate('/equipment'); })}>{busy ? 'Deleting…' : 'Confirm delete'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
