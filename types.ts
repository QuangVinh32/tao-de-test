export interface Word {
  ko: string;
  vi: string; // có thể nhiều nghĩa, ngăn cách bằng ; hoặc ,
}

export interface Lesson {
  id: string;
  title: string;
  words: Word[];
}

export type Direction = 'ko-vi' | 'vi-ko' | 'mixed';
export type QType = 'choice' | 'typing' | 'mixed';

export interface TestConfig {
  lessonIds: string[];
  direction: Direction;
  qType: QType;
  count: number;
}

export interface Question {
  id: number;
  type: 'choice' | 'typing';
  dir: 'ko-vi' | 'vi-ko';
  prompt: string;
  answer: string;
  options?: string[];
}
