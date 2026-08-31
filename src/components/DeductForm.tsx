import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../lib/store';

export default function DeductForm({ unitId }: { unitId: string }) {
  const { dispatch, toast } = useApp();
  const [item, setItem] = useState('');
  const [cost, setCost] = useState('');

  const submit = () => {
    const c = parseInt(cost || '0', 10);
    if (!item.trim() || !c) {
      toast('Add an item and its cost', 'warn');
      return;
    }
    dispatch({ type: 'ADD_DEDUCTION', unitId, item: item.trim(), cost: c });
    toast('Deduction recorded against deposit');
    setItem('');
    setCost('');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        className="inp min-w-0 flex-1 basis-36"
        placeholder="Damaged item / reason"
        value={item}
        onChange={(e) => setItem(e.target.value)}
      />
      <input
        className="inp tnum w-28"
        type="number"
        inputMode="numeric"
        placeholder="Rs"
        value={cost}
        onChange={(e) => setCost(e.target.value)}
      />
      <button
        onClick={submit}
        className="inline-flex items-center gap-1 rounded-lg bg-pine px-3 py-2.5 text-[12.5px] font-bold text-emerald-50 transition hover:bg-pine-deep active:scale-95"
      >
        <Plus size={14} /> Deduct
      </button>
    </div>
  );
}
