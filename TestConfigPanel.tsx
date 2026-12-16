import { useMemo, useState } from 'react';
import { lessons } from './index';
import type { Direction, QType, TestConfig } from './types';

interface Props {
  onStart: (cfg: TestConfig) => void;
}

const dirOptions: { value: Direction; label: string }[] = [
  { value: 'ko-vi', label: 'Hàn → Việt' },
  { value: 'vi-ko', label: 'Việt → Hàn' },
  { value: 'mixed', label: 'Trộn' },
];

const typeOptions: { value: QType; label: string }[] = [
  { value: 'choice', label: 'Trắc nghiệm' },
  { value: 'typing', label: 'Tự điền' },
  { value: 'mixed', label: 'Trộn' },
];

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
            value === o.value
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function TestConfigPanel({ onStart }: Props) {
  const [selected, setSelected] = useState<string[]>([lessons[0]?.id].filter(Boolean));
  const [direction, setDirection] = useState<Direction>('ko-vi');
  const [qType, setQType] = useState<QType>('choice');
  const [count, setCount] = useState(10);

  const total = useMemo(
    () => lessons.filter((l) => selected.includes(l.id)).reduce((s, l) => s + l.words.length, 0),
    [selected]
  );

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const allSelected = selected.length === lessons.length;

  return (
    <div className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">1. Chọn bài</h2>
          <button
            type="button"
            className="text-sm text-indigo-600 hover:underline"
            onClick={() => setSelected(allSelected ? [] : lessons.map((l) => l.id))}
          >
            {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {lessons.map((l) => (
            <label
              key={l.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${
                selected.includes(l.id) ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200'
              }`}
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-indigo-600"
                checked={selected.includes(l.id)}
                onChange={() => toggle(l.id)}
              />
              <span className="flex-1 text-slate-800">{l.title}</span>
              <span className="text-slate-500">{l.words.length} từ</span>
            </label>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-slate-800">2. Chiều dịch</h2>
        <Segmented value={direction} options={dirOptions} onChange={setDirection} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-slate-800">3. Dạng câu hỏi</h2>
        <Segmented value={qType} options={typeOptions} onChange={setQType} />
      </section>

      <section>
        <h2 className="mb-2 font-semibold text-slate-800">
          4. Số câu: <span className="text-indigo-600">{Math.min(count, Math.max(total, 1))}</span>
        </h2>
        <input
          type="range"
          min={1}
          max={Math.max(total, 1)}
          value={Math.min(count, Math.max(total, 1))}
          onChange={(e) => setCount(Number(e.target.value))}
          disabled={total === 0}
          className="w-full accent-indigo-600"
        />
        <p className="text-xs text-slate-500">Tối đa {total} câu theo các bài đã chọn.</p>
      </section>

      <button
        type="button"
        disabled={total === 0}
        onClick={() =>
          onStart({ lessonIds: selected, direction, qType, count: Math.min(count, total) })
        }
        className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        Tạo đề test
      </button>
    </div>
  );
}
