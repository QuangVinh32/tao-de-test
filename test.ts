import type { Lesson, Question, TestConfig, Word } from './types';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function normalize(s: string): string {
  return s.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
}

const splitAlts = (s: string) => s.split(/[;,/]/).map(normalize).filter(Boolean);

export function isCorrect(q: Question, input: string | undefined): boolean {
  if (!input) return false;
  if (q.type === 'choice') return input === q.answer;
  return splitAlts(q.answer).includes(normalize(input));
}

export function getWords(lessons: Lesson[], ids: string[]): Word[] {
  return lessons.filter((l) => ids.includes(l.id)).flatMap((l) => l.words);
}

export function generateTest(words: Word[], cfg: TestConfig): Question[] {
  const picked = shuffle(words).slice(0, Math.min(cfg.count, words.length));

  return picked.map((w, i) => {
    const dir = cfg.direction === 'mixed' ? (Math.random() < 0.5 ? 'ko-vi' : 'vi-ko') : cfg.direction;
    let type = cfg.qType === 'mixed' ? (Math.random() < 0.5 ? 'choice' : 'typing') : cfg.qType;

    const prompt = dir === 'ko-vi' ? w.ko : w.vi;
    const answer = dir === 'ko-vi' ? w.vi : w.ko;

    let options: string[] | undefined;
    if (type === 'choice') {
      const pool = Array.from(
        new Set(words.filter((x) => x !== w).map((x) => (dir === 'ko-vi' ? x.vi : x.ko)))
      ).filter((x) => x !== answer);
      const distractors = shuffle(pool).slice(0, 3);
      if (distractors.length >= 1) options = shuffle([answer, ...distractors]);
      else type = 'typing'; // không đủ từ để tạo đáp án nhiễu
    }

    return { id: i + 1, type, dir, prompt, answer, options } as Question;
  });
}
