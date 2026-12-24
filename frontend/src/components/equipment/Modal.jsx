import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Native dialog gives focus trapping and Escape to close.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-700/80 bg-[#0b1324] p-6 text-slate-100 shadow-2xl shadow-black/70 backdrop:bg-[#020617]/75 backdrop:backdrop-blur-xs"
    >
      <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-800 pb-3.5">
        <h2 className="text-lg font-semibold tracking-tight text-white">{title}</h2>
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
