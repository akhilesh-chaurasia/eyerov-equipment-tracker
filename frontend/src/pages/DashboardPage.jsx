import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { getStats, listEquipment } from '../api/equipmentApi';
import { message } from '../api/axiosClient';
import { useLive } from '../context/SocketContext';
import { STATUS } from '../utils/statusConfig';
import EquipmentFormModal from '../components/equipment/EquipmentFormModal';

export default function DashboardPage() {
  const { version, refresh, highlightedId } = useLive();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let stale = false;
    Promise.all([getStats(), listEquipment({ limit: 5, sortBy: 'updatedAt' })])
      .then(([stats, recent]) => { if (!stale) { setData({ stats, recent: recent.data }); setError(''); } })
      .catch((e) => !stale && setError(message(e)));
    return () => { stale = true; };
  }, [version]);

  const card = 'rounded-lg border border-slate-200 bg-white p-4';
  return (
    <>
      <div className="mb-6 flex flex-wrap justify-between gap-3">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <button className="btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add equipment</button>
      </div>
      {error && <div role="alert" className="mb-4 text-red-800">{error} <button className="underline" onClick={refresh}>Retry</button></div>}
      {!data && !error && <div aria-label="Loading" className="h-64 animate-pulse rounded-lg bg-slate-200" />}
      {data && (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[['total', 'Total equipment'], ...Object.entries(STATUS).map(([k, s]) => [k, s.label])].map(([key, label]) => (
              <div key={key} className={card}><dt className="text-sm text-slate-600">{label}</dt><dd className="text-3xl font-semibold">{data.stats[key]}</dd></div>
            ))}
          </dl>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className={card}>
              <h2 className="mb-3 font-semibold">Status distribution</h2>
              {Object.entries(STATUS).map(([key, s]) => (
                <label key={key} className="mb-3 block text-sm">{s.label}: {data.stats[key]}
                  <progress className="block h-2 w-full" max={data.stats.total || 1} value={data.stats[key]} />
                </label>
              ))}
            </section>
            <section className={card}>
              <h2 className="mb-3 font-semibold">Recently updated</h2>
              {data.recent.length === 0 && <p className="text-sm text-slate-600">No equipment yet.</p>}
              <ul className="divide-y divide-slate-100">
                {data.recent.map((item) => (
                  <li key={item._id} className={`flex justify-between gap-3 rounded px-1 py-2 text-sm transition-colors duration-500 ${highlightedId === item._id ? 'bg-blue-50' : ''}`}>
                    <Link className="font-medium break-all text-blue-700 hover:underline" to={`/equipment/${item._id}`}>{item.name}</Link>
                    <span className={`shrink-0 rounded-full border px-2 ${STATUS[item.status].style}`}>{STATUS[item.status].label}</span>
                  </li>
                ))}
              </ul>
              <Link className="mt-3 inline-block text-sm text-blue-700 underline" to="/equipment">View all equipment</Link>
            </section>
          </div>
        </>
      )}
      {adding && <EquipmentFormModal onClose={() => setAdding(false)} onSaved={refresh} />}
    </>
  );
}
