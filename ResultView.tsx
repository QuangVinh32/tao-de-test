import { isCorrect } from './test';
import type { Question } from './types';

interface Props {
  questions: Question[];
  answers: Record<number, string>;
  onNewTest: () => void;
  onRetryWrong: (wrong: Question[]) => void;
  onBack: () => void;
}

export default function ResultView({ questions, answers, onNewTest, onRetryWrong, onBack }: Props) {
  const results = questions.map((q) => ({ q, ok: isCorrect(q, answers[q.id]) }));
  const correct = results.filter((r) => r.ok).length;
  const wrong = results.filter((r) => !r.ok).map((r) => r.q);
  const pct = Math.round((correct / questions.length) * 100);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <p className="text-slate-500">Kết quả</p>
        <p className="text-5xl font-bold text-indigo-600">
          {correct}/{questions.length}
        </p>
        <p className="mt-1 text-slate-600">{pct}% chính xác</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button onClick={onNewTest} className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">
            Đề mới cùng cấu hình
          </button>
          {wrong.length > 0 && (
            <button
              onClick={() => onRetryWrong(wrong)}
              className="rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600"
            >
              Làm lại {wrong.length} câu sai
            </button>
          )}
          <button onClick={onBack} className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-50">
            Đổi cấu hình
          </button>
        </div>
      </div>

      {results.map(({ q, ok }, idx) => (
        <div
          key={q.id}
          className={`rounded-2xl border-l-4 bg-white p-4 shadow-sm ring-1 ring-slate-200 ${
            ok ? 'border-l-emerald-500' : 'border-l-rose-500'
          }`}
        >
          <p className="text-xs text-slate-400">Câu {idx + 1}</p>
          <p className="text-xl font-semibold text-slate-900">{q.prompt}</p>
          <p className="mt-2 text-sm">
            Bạn chọn:{' '}
            <span className={ok ? 'text-emerald-700' : 'text-rose-600'}>
              {answers[q.id]?.trim() || '(bỏ trống)'}
            </span>
          </p>
          {!ok && (
            <p className="text-sm">
              Đáp án đúng: <span className="font-medium text-emerald-700">{q.answer}</span>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
