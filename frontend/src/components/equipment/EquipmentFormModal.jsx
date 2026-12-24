import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { createEquipment, updateEquipment } from '../../api/equipmentApi';
import { message } from '../../api/axiosClient';
import { STATUS } from '../../utils/statusConfig';

const FIELDS = [
  { key: 'name', label: 'Equipment name', placeholder: 'e.g. EyeROV Tuna-03', max: 100 },
  { key: 'type', label: 'Equipment type', placeholder: 'e.g. ROV, Sonar, Sensor', max: 60 },
];

export default function EquipmentFormModal({ item, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: item?.name || '',
    type: item?.type || '',
    status: item?.status || 'available',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    for (const { key, max } of FIELDS) {
      const length = form[key].trim().length;
      if (length < 2 || length > max) found[key] = `Enter 2 to ${max} characters.`;
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      // When editing, send only changed fields so another tab's status change is not overwritten.
      const changes = item
        ? Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== item[k]))
        : form;
      if (!item) await createEquipment(changes);
      else if (Object.keys(changes).length) await updateEquipment(item._id, changes);
      toast.success(item ? 'Equipment saved' : 'Equipment added');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(message(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={item ? 'Edit Equipment' : 'Add Equipment'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {FIELDS.map(({ key, label, placeholder }) => (
          <label key={key} className="block text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
            <input
              className={`field mt-1.5 normal-case tracking-normal ${errors[key] ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25' : ''}`}
              placeholder={placeholder}
              value={form[key]}
              aria-invalid={!!errors[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
            {errors[key] && (
              <span className="mt-1 block text-xs font-normal normal-case tracking-normal text-rose-400">
                {errors[key]}
              </span>
            )}
          </label>
        ))}

        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          Status
          <select
            className="field mt-1.5 normal-case tracking-normal"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {Object.entries(STATUS).map(([v, s]) => (
              <option key={v} value={v}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Saving…' : item ? 'Save changes' : 'Add equipment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
