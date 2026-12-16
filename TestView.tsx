import { useState } from 'react';
import type { Question } from './types';

interface Props {
  questions: Question[];
  onSubmit: (answers: Record<number, string>) => void;
  onBack: () => void;
}

export default function TestView({ questions, onSubmit, onBack }: Props) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const answered = questions.filter((q) => answers[q.id]?.trim()).length;
  const set = (id: number, v: string) => setAnswers((a) => ({ ...a, [id]: v }));

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 rounded-xl bg-white/90 p-3 shadow-sm ring-1 ring-slate-200 backdrop-blur">
        <div className="mb-1 flex justify-between text-sm text-slate-600">
          <span>
            Đã làm {answered}/{questions.length}
          </span>
          <button onClick={onBack} className="text-indigo-600 hover:underline">
            ← Đổi cấu hình
          </button>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-indigo-600 transition-all"
            style={{ width: `${(answered / questions.length) * 100}%` }}
          />
        </div>
      </div>

      {questions.map((q, idx) => (
        <div key={q.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">
            Câu {idx + 1} · {q.dir === 'ko-vi' ? 'Hàn → Việt' : 'Việt → Hàn'}
          </p>
          <p className="mb-4 text-2xl font-semibold text-slate-900">{q.prompt}</p>

          {q.type === 'choice' ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options!.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => set(q.id, opt)}
                  className={`rounded-lg border px-4 py-2 text-left transition ${
                    answers[q.id] === opt
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : (
            <input
              type="text"
              value={answers[q.id] ?? ''}
              onChange={(e) => set(q.id, e.target.value)}
              placeholder={q.dir === 'ko-vi' ? 'Nhập nghĩa tiếng Việt' : 'Nhập từ tiếng Hàn'}
              className="w-full rounded-lg border border-slate-300 px-4 py-2 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          )}
        </div>
      ))}

      <button
        onClick={() => onSubmit(answers)}
        className="w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700"
      >
        Nộp bài
      </button>
    </div>
  );
}
