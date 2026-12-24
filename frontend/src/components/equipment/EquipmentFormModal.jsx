import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { createEquipment, updateEquipment } from '../../api/equipmentApi';
import { message } from '../../api/axiosClient';
import { STATUS } from '../../utils/statusConfig';

const LIMITS = { name: 100, type: 60 };

export default function EquipmentFormModal({ item, onClose, onSaved }) {
  const [form, setForm] = useState({ name: item?.name || '', type: item?.type || '', status: item?.status || 'available' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    for (const [key, max] of Object.entries(LIMITS)) {
      const length = form[key].trim().length;
      if (length < 2 || length > max) found[key] = `Enter 2 to ${max} characters.`;
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      // When editing, send only changed fields so another tab's status change is not overwritten.
      const changes = item ? Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== item[k])) : form;
      if (!item) await createEquipment(changes);
      else if (Object.keys(changes).length) await updateEquipment(item._id, changes);
      toast.success(item ? 'Equipment saved' : 'Equipment added');
      onSaved();
      onClose();
    } catch (err) { toast.error(message(err)); setBusy(false); }
  };

  return (
    <Modal title={item ? 'Edit equipment' : 'Add equipment'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {Object.keys(LIMITS).map((key) => (
          <label key={key} className="block text-sm capitalize">{key}
            <input className="field mt-1" value={form[key]} aria-invalid={!!errors[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            {errors[key] && <span className="text-red-700 normal-case">{errors[key]}</span>}
          </label>
        ))}
        <label className="block text-sm">Status
          <select className="field mt-1" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
