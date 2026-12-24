import { useEffect, useRef } from 'react';

// Native dialog gives focus trapping and Escape to close.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg p-6 text-slate-900 backdrop:bg-navy/70">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}
