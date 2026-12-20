import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { useLayoutEffect, useRef, useState } from 'react';

type Direction = 'ko-vi' | 'vi-ko' | 'mixed';
type VocabularyRow = { id: number; ko: string; vi: string };
type SentenceRow = { id: number; vi: string };
type PageLayout = {
  key: string;
  wordPageSize: number;
  inlineSentenceLimit: number;
  sentencePageSize: number;
};

const ROWS_PER_PAGE = 40;
const PAIRS_PER_ROW = 2;
const SENTENCES_PER_PAGE = 40;
const MAX_INLINE_SENTENCES = 12;
const emptyRows = Array.from({ length: 8 }, (_, id) => ({ id, ko: '', vi: '' }));
const koreanKeyboardRows = [
  [['Q', 'ㅂ'], ['W', 'ㅈ'], ['E', 'ㄷ'], ['R', 'ㄱ'], ['T', 'ㅅ'], ['Y', 'ㅛ'], ['U', 'ㅕ'], ['I', 'ㅑ'], ['O', 'ㅐ'], ['P', 'ㅔ']],
  [['A', 'ㅁ'], ['S', 'ㄴ'], ['D', 'ㅇ'], ['F', 'ㄹ'], ['G', 'ㅎ'], ['H', 'ㅗ'], ['J', 'ㅓ'], ['K', 'ㅏ'], ['L', 'ㅣ']],
  [['Z', 'ㅋ'], ['X', 'ㅌ'], ['C', 'ㅊ'], ['V', 'ㅍ'], ['B', 'ㅠ'], ['N', 'ㅜ'], ['M', 'ㅡ']],
];
const shiftedKoreanKeys: Record<string, string> = {
  Q: 'ㅃ',
  W: 'ㅉ',
  E: 'ㄸ',
  R: 'ㄲ',
  T: 'ㅆ',
  O: 'ㅒ',
  P: 'ㅖ',
};
const koreanInitialIndexes: Record<string, number> = {
  ㄱ: 0, ㄲ: 1, ㄴ: 2, ㄷ: 3, ㄸ: 4, ㄹ: 5, ㅁ: 6, ㅂ: 7, ㅃ: 8,
  ㅅ: 9, ㅆ: 10, ㅇ: 11, ㅈ: 12, ㅉ: 13, ㅊ: 14, ㅋ: 15, ㅌ: 16,
  ㅍ: 17, ㅎ: 18,
};
const koreanVowelIndexes: Record<string, number> = {
  ㅏ: 0, ㅐ: 1, ㅑ: 2, ㅒ: 3, ㅓ: 4, ㅔ: 5, ㅕ: 6, ㅖ: 7, ㅗ: 8,
  ㅘ: 9, ㅙ: 10, ㅚ: 11, ㅛ: 12, ㅜ: 13, ㅝ: 14, ㅞ: 15, ㅟ: 16,
  ㅠ: 17, ㅡ: 18, ㅢ: 19, ㅣ: 20,
};
const koreanFinalIndexes: Record<string, number> = {
  ㄱ: 1, ㄲ: 2, ㄳ: 3, ㄴ: 4, ㄵ: 5, ㄶ: 6, ㄷ: 7, ㄹ: 8, ㄺ: 9,
  ㄻ: 10, ㄼ: 11, ㄽ: 12, ㄾ: 13, ㄿ: 14, ㅀ: 15, ㅁ: 16, ㅂ: 17,
  ㅄ: 18, ㅅ: 19, ㅆ: 20, ㅇ: 21, ㅈ: 22, ㅊ: 23, ㅋ: 24, ㅌ: 25,
  ㅍ: 26, ㅎ: 27,
};
const koreanCompoundInitials: Record<string, string> = {
  ㄱㄱ: 'ㄲ', ㄷㄷ: 'ㄸ', ㅂㅂ: 'ㅃ', ㅅㅅ: 'ㅆ', ㅈㅈ: 'ㅉ',
};
const koreanCompoundVowels: Record<string, string> = {
  ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ',
  ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ', ㅏㅣ: 'ㅐ', ㅑㅣ: 'ㅒ', ㅓㅣ: 'ㅔ', ㅕㅣ: 'ㅖ',
};
const koreanCompoundFinals: Record<string, string> = {
  ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ',
  ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ',
};

function preserveSentenceLineBreaks(value: string) {
  return value.replace(/\r\n?/g, '\n');
}

function composeKoreanJamo(sequence: string) {
  let composed = '';
  let index = 0;

  while (index < sequence.length) {
    let initial: string;
    if (koreanVowelIndexes[sequence[index]] !== undefined) {
      initial = 'ㅇ';
    } else if (koreanInitialIndexes[sequence[index]] !== undefined) {
      const doubledInitial = koreanCompoundInitials[sequence.slice(index, index + 2)];
      if (doubledInitial && koreanVowelIndexes[sequence[index + 2]] !== undefined) {
        initial = doubledInitial;
        index += 2;
      } else {
        initial = sequence[index];
        index += 1;
      }
    } else {
      composed += sequence[index];
      index += 1;
      continue;
    }

    let vowel = sequence[index];
    if (koreanVowelIndexes[vowel] === undefined) {
      composed += initial;
      continue;
    }
    index += 1;

    while (index < sequence.length) {
      const combinedVowel = koreanCompoundVowels[`${vowel}${sequence[index]}`];
      if (!combinedVowel) break;
      vowel = combinedVowel;
      index += 1;
    }

    let final = '';
    const candidateFinal = sequence[index];
    if (koreanFinalIndexes[candidateFinal] !== undefined) {
      const candidateCluster = koreanCompoundFinals[
        `${candidateFinal}${sequence[index + 1] ?? ''}`
      ];
      if (
        candidateCluster &&
        koreanVowelIndexes[sequence[index + 2]] === undefined
      ) {
        final = candidateCluster;
        index += 2;
      } else if (koreanVowelIndexes[sequence[index + 1]] === undefined) {
        final = candidateFinal;
        index += 1;
      }
    }

    const syllableCode =
      0xac00 +
      ((koreanInitialIndexes[initial] * 21 + koreanVowelIndexes[vowel]) * 28) +
      (koreanFinalIndexes[final] ?? 0);
    composed += String.fromCharCode(syllableCode);
  }

  return composed;
}

type ActiveKoreanInput = { input: HTMLInputElement; updateValue: (value: string) => void };
type KoreanComposition = ActiveKoreanInput & { start: number; jamo: string; output: string };

function WorksheetHeader({
  title,
  durationMinutes,
  totalPoints,
}: {
  title: string;
  durationMinutes: number;
  totalPoints: number;
}) {
  return (
    <>
      <div className="paper-kicker">
        <strong>DU HỌC CÙNG ALPHA</strong>
        <strong>MÃ ĐỀ KR-01</strong>
      </div>
      <h2 className="paper-title">{title || 'Đề kiểm tra từ vựng tiếng Hàn'}</h2>
      <p className="paper-subtitle">
        <span className="duration-text">Thời gian: {durationMinutes} phút</span>
        <span className="subtitle-separator">·</span>
        Tổng điểm: {totalPoints.toLocaleString('vi-VN')}
      </p>
      <div className="worksheet-meta">
        <div className="student-details">
          <span className="student-name">Họ và tên: <i /></span>
          <span>Lớp: <i /></span>
          <span>Ngày: <i /></span>
        </div>
        <div className="score-box" aria-label="Ô ghi điểm">
          <span className="score-label"><span className="score-label-text">ĐIỂM</span></span>
          <span className="score-value" />
        </div>
      </div>
    </>
  );
}

export default function App() {
  const [rows, setRows] = useState<VocabularyRow[]>(emptyRows);
  const [nextId, setNextId] = useState(emptyRows.length);
  const [direction, setDirection] = useState<Direction>('mixed');
  const [title, setTitle] = useState('Đề kiểm tra từ vựng tiếng Hàn');
  const [durationMinutes, setDurationMinutes] = useState<number | ''>(30);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfMessage, setPdfMessage] = useState('');
  const [showKoreanKeyboard, setShowKoreanKeyboard] = useState(false);
  const [isKoreanShifted, setIsKoreanShifted] = useState(false);
  const [keyboardNotice, setKeyboardNotice] = useState('Chọn ô tiếng Hàn rồi bấm phím để nhập.');
  const [sentenceRows, setSentenceRows] = useState<SentenceRow[]>([]);
  const [nextSentenceId, setNextSentenceId] = useState(1);
  const [linkCopied, setLinkCopied] = useState(false);
  const activeKoreanInputRef = useRef<ActiveKoreanInput | null>(null);
  const koreanCompositionRef = useRef<KoreanComposition | null>(null);
  const documentStackRef = useRef<HTMLDivElement | null>(null);
  const [pageLayout, setPageLayout] = useState<PageLayout | null>(null);

  const words = rows.filter((row) => row.ko.trim() || row.vi.trim());
  const sentences = sentenceRows.filter((row) => row.vi.trim());
  const worksheetDuration = durationMinutes === '' ? 30 : durationMinutes;
  const layoutKey = JSON.stringify([
    words.map((word) => [word.ko, word.vi]),
    sentences.map((sentence) => sentence.vi),
    title,
    worksheetDuration,
  ]);
  const currentPageLayout = pageLayout?.key === layoutKey ? pageLayout : null;
  const wordPageSize = currentPageLayout?.wordPageSize ?? ROWS_PER_PAGE;
  const pages = Array.from(
    { length: Math.ceil(words.length / wordPageSize) },
    (_, page) => words.slice(page * wordPageSize, (page + 1) * wordPageSize)
  );
  const lastVocabularyPageSize = pages[pages.length - 1]?.length ?? 0;
  const estimatedInlineSentenceLimit = 6 +
    Math.floor((wordPageSize - lastVocabularyPageSize) / PAIRS_PER_ROW);
  const baseInlineSentenceLimit = pages.length > 0
    ? Math.min(
        MAX_INLINE_SENTENCES,
        estimatedInlineSentenceLimit + (estimatedInlineSentenceLimit % 2)
      )
    : 0;
  const inlineSentenceLimit =
    currentPageLayout?.inlineSentenceLimit ?? baseInlineSentenceLimit;
  const sentencePageSize =
    currentPageLayout?.sentencePageSize ?? SENTENCES_PER_PAGE;
  const sentencesOnVocabularyPage = Math.min(sentences.length, inlineSentenceLimit);
  const remainingSentences = sentences.slice(sentencesOnVocabularyPage);
  const remainingSentencePages = Array.from(
    { length: Math.ceil(remainingSentences.length / sentencePageSize) },
    (_, page) =>
      remainingSentences.slice(
        page * sentencePageSize,
        (page + 1) * sentencePageSize
      )
  );
  const totalPreviewPages = Math.max(
    pages.length + remainingSentencePages.length,
    sentences.length > 0 ? 1 : 1
  );
  const hasContent = words.length > 0 || sentences.length > 0;
  const totalPoints = (words.length + sentences.length) * 0.5;

  useLayoutEffect(() => {
    const documentStack = documentStackRef.current;
    if (!documentStack) return;

    const layout = currentPageLayout ?? {
      key: layoutKey,
      wordPageSize: ROWS_PER_PAGE,
      inlineSentenceLimit: baseInlineSentenceLimit,
      sentencePageSize: SENTENCES_PER_PAGE,
    };
    const paperPages = Array.from(
      documentStack.querySelectorAll<HTMLElement>('.paper-page')
    );

    for (const paperPage of paperPages) {
      const minimumHeight = Number.parseFloat(
        getComputedStyle(paperPage).minHeight
      );
      if (minimumHeight <= 0 || paperPage.getBoundingClientRect().height <= minimumHeight + 1) {
        continue;
      }

      if (
        paperPage.dataset.layoutPageKind === 'vocabulary' &&
        paperPage.dataset.layoutHasSentences === 'true' &&
        layout.inlineSentenceLimit > 0
      ) {
        setPageLayout({
          ...layout,
          inlineSentenceLimit: layout.inlineSentenceLimit - 1,
        });
        return;
      }

      if (
        paperPage.dataset.layoutPageKind === 'vocabulary' &&
        layout.wordPageSize > PAIRS_PER_ROW
      ) {
        setPageLayout({
          ...layout,
          wordPageSize: layout.wordPageSize - PAIRS_PER_ROW,
          inlineSentenceLimit: 0,
        });
        return;
      }

      if (
        paperPage.dataset.layoutPageKind === 'sentences' &&
        layout.sentencePageSize > 1
      ) {
        setPageLayout({
          ...layout,
          sentencePageSize: layout.sentencePageSize - 1,
        });
        return;
      }
    }
  }, [
    baseInlineSentenceLimit,
    currentPageLayout,
    layoutKey,
    remainingSentencePages.length,
    sentencesOnVocabularyPage,
    wordPageSize,
  ]);
  const isMobileDevice = () =>
    window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;
  const isZaloWebView = () =>
    /Zalo|ZaloBusiness/i.test(navigator.userAgent) ||
    /; wv\)/i.test(navigator.userAgent);
  const copySiteLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
    } catch {
      setLinkCopied(false);
    }
  };
  const createDownloadName = () => {
    const now = new Date();
    const time = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
      '-',
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0'),
      String(now.getSeconds()).padStart(2, '0'),
    ].join('');
    return `De_${time}`;
  };

  const printWorksheet = () => {
    const originalTitle = document.title;
    document.title = createDownloadName();
    window.addEventListener(
      'afterprint',
      () => {
        document.title = originalTitle;
      },
      { once: true }
    );
    window.print();
  };

  const downloadWorksheetPdf = async () => {
    if (isGeneratingPdf) return;

    setIsGeneratingPdf(true);
    setPdfMessage('Đang tạo file PDF...');

    try {
      await document.fonts?.ready;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });
      const paperPages = Array.from(document.querySelectorAll<HTMLElement>('.paper-page'));

      for (let index = 0; index < paperPages.length; index += 1) {
        const canvas = await html2canvas(paperPages[index], {
          scale: 4,
          useCORS: true,
          backgroundColor: '#fffefa',
          logging: false,
          windowWidth: 1024,
          windowHeight: 1123,
          onclone: (_document, clonedPage) => {
            clonedPage.classList.add('pdf-render');
            clonedPage.style.setProperty('width', '210mm');
            clonedPage.style.setProperty('height', '297mm');
            clonedPage.style.setProperty('min-height', '297mm');
            clonedPage.style.setProperty('max-width', 'none');
            clonedPage.style.setProperty('margin', '0');
            clonedPage.style.setProperty('padding', '12mm 12.5mm 10mm');
            clonedPage.style.setProperty('box-shadow', 'none');
          },
        });
        const image = canvas.toDataURL('image/png');

        if (index > 0) pdf.addPage('a4', 'portrait');
        pdf.addImage(image, 'PNG', 0, 0, 210, 297);
      }

      const fileName = `${createDownloadName()}.pdf`;
      const blob = pdf.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });

      if (isMobileDevice()) {
        type SaveFilePickerWindow = Window & {
          showSaveFilePicker?: (options?: {
            suggestedName?: string;
            types?: Array<{
              description?: string;
              accept: Record<string, string[]>;
            }>;
          }) => Promise<{ createWritable: () => Promise<{
            write: (data: Blob) => Promise<void>;
            close: () => Promise<void>;
          }> }>;
        };

        const saveFilePickerWindow = window as SaveFilePickerWindow;
        if (typeof saveFilePickerWindow.showSaveFilePicker === 'function') {
          const handle = await saveFilePickerWindow.showSaveFilePicker({
            suggestedName: fileName,
            types: [{
              description: 'PDF Document',
              accept: { 'application/pdf': ['.pdf'] },
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          setPdfMessage(`Đã lưu ${fileName}`);
          return;
        }
      }

      if (
        isMobileDevice() &&
        navigator.share &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: title || 'Đề kiểm tra từ vựng',
        });
        setPdfMessage('Đã mở cửa sổ chia sẻ hoặc lưu PDF.');
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPdfMessage(`Đã tải ${fileName}`);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setPdfMessage('Đã hủy chia sẻ PDF.');
      } else {
        setPdfMessage('Không tạo được PDF. Hãy mở bằng Chrome/Safari rồi thử lại.');
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const updateRow = (id: number, field: 'ko' | 'vi', value: string) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const updateKoreanInput = (
    activeInput: ActiveKoreanInput,
    value: string,
    caretPosition: number
  ) => {
    activeInput.updateValue(value);
    window.requestAnimationFrame(() => {
      if (activeInput.input.isConnected) {
        activeInput.input.focus();
        activeInput.input.setSelectionRange(caretPosition, caretPosition);
      }
    });
  };

  const insertKoreanJamo = (jamo: string) => {
    const activeInput = activeKoreanInputRef.current;
    if (!activeInput || activeInput.input.disabled) {
      setKeyboardNotice('Hãy chọn ô tiếng Hàn cần nhập trước.');
      return;
    }

    const { input } = activeInput;
    const selectionStart = input.selectionStart ?? input.value.length;
    const selectionEnd = input.selectionEnd ?? selectionStart;
    const previousComposition = koreanCompositionRef.current;
    const canContinueComposition =
      previousComposition?.input === input &&
      selectionStart === previousComposition.start + previousComposition.output.length &&
      selectionEnd === selectionStart;
    const start = canContinueComposition ? previousComposition.start : selectionStart;
    const end = canContinueComposition
      ? previousComposition.start + previousComposition.output.length
      : selectionEnd;
    const jamoSequence = canContinueComposition
      ? previousComposition.jamo + jamo
      : jamo;
    const output = composeKoreanJamo(jamoSequence);
    const nextValue = input.value.slice(0, start) + output + input.value.slice(end);
    const caretPosition = start + output.length;

    koreanCompositionRef.current = { ...activeInput, start, jamo: jamoSequence, output };
    updateKoreanInput(activeInput, nextValue, caretPosition);
    setKeyboardNotice('Đang nhập tiếng Hàn.');
  };

  const insertKoreanSpace = () => {
    const activeInput = activeKoreanInputRef.current;
    if (!activeInput || activeInput.input.disabled) {
      setKeyboardNotice('Hãy chọn ô tiếng Hàn cần nhập trước.');
      return;
    }

    const { input } = activeInput;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const nextValue = `${input.value.slice(0, start)} ${input.value.slice(end)}`;
    koreanCompositionRef.current = null;
    updateKoreanInput(activeInput, nextValue, start + 1);
  };

  const removeKoreanCharacter = () => {
    const activeInput = activeKoreanInputRef.current;
    if (!activeInput || activeInput.input.disabled) {
      setKeyboardNotice('Hãy chọn ô tiếng Hàn cần sửa trước.');
      return;
    }

    const { input } = activeInput;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const previousComposition = koreanCompositionRef.current;
    if (
      previousComposition?.input === input &&
      start === previousComposition.start + previousComposition.output.length &&
      end === start
    ) {
      const jamoSequence = previousComposition.jamo.slice(0, -1);
      const output = composeKoreanJamo(jamoSequence);
      const nextValue =
        input.value.slice(0, previousComposition.start) +
        output +
        input.value.slice(previousComposition.start + previousComposition.output.length);
      koreanCompositionRef.current = jamoSequence
        ? { ...activeInput, start: previousComposition.start, jamo: jamoSequence, output }
        : null;
      updateKoreanInput(activeInput, nextValue, previousComposition.start + output.length);
      return;
    }

    const deleteStart = start === end ? Math.max(0, start - 1) : start;
    const nextValue = input.value.slice(0, deleteStart) + input.value.slice(end);
    koreanCompositionRef.current = null;
    updateKoreanInput(activeInput, nextValue, deleteStart);
  };

  const addRow = () => {
    setRows((current) => [...current, { id: nextId, ko: '', vi: '' }]);
    setNextId((current) => current + 1);
  };

  const removeRow = (id: number) => {
    setRows((current) => current.filter((row) => row.id !== id));
  };

  const addSentence = () => {
    setSentenceRows((current) => [...current, { id: nextSentenceId, vi: '' }]);
    setNextSentenceId((current) => current + 1);
  };

  const updateSentence = (id: number, value: string) => {
    setSentenceRows((current) =>
      current.map((row) => (row.id === id ? { ...row, vi: value } : row))
    );
  };

  const removeSentence = (id: number) => {
    setSentenceRows((current) => current.filter((row) => row.id !== id));
  };

  const shuffleSentences = () => {
    setSentenceRows((current) => {
      const sentencePositions = current.flatMap((row, index) =>
        row.vi.trim() ? [index] : []
      );
      const shuffledSentences = sentencePositions.map((position) => current[position]);

      for (let index = shuffledSentences.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [shuffledSentences[index], shuffledSentences[randomIndex]] = [
          shuffledSentences[randomIndex],
          shuffledSentences[index],
        ];
      }

      const shuffledRows = [...current];
      sentencePositions.forEach((position, index) => {
        shuffledRows[position] = shuffledSentences[index];
      });
      return shuffledRows;
    });
  };

  const moveQuestion = (id: number, offset: -1 | 1) => {
    setRows((current) => {
      const questionPositions = current.flatMap((row, index) =>
        row.ko.trim() || row.vi.trim() ? [index] : []
      );
      const questionIndex = questionPositions.findIndex((position) => current[position].id === id);
      const targetIndex = questionIndex + offset;

      if (questionIndex < 0 || targetIndex < 0 || targetIndex >= questionPositions.length) {
        return current;
      }

      const reordered = [...current];
      const currentPosition = questionPositions[questionIndex];
      const targetPosition = questionPositions[targetIndex];
      [reordered[currentPosition], reordered[targetPosition]] = [
        reordered[targetPosition],
        reordered[currentPosition],
      ];
      return reordered;
    });
  };

  const shuffleQuestions = () => {
    setRows((current) => {
      const questionPositions = current.flatMap((row, index) =>
        row.ko.trim() || row.vi.trim() ? [index] : []
      );
      const shuffledQuestions = questionPositions.map((position) => current[position]);

      for (let currentIndex = shuffledQuestions.length - 1; currentIndex > 0; currentIndex--) {
        const randomIndex = Math.floor(Math.random() * (currentIndex + 1));
        [shuffledQuestions[currentIndex], shuffledQuestions[randomIndex]] = [
          shuffledQuestions[randomIndex],
          shuffledQuestions[currentIndex],
        ];
      }

      const shuffledRows = [...current];
      questionPositions.forEach((position, index) => {
        shuffledRows[position] = shuffledQuestions[index];
      });
      return shuffledRows;
    });
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Du học cùng Alpha - Soạn đề từ vựng">
          <span className="brand-mark">가</span>
          <span>DU HỌC CÙNG <b>ALPHA</b></span>
        </a>
        <div className="topbar-actions">
          <button
            type="button"
            className="keyboard-toggle"
            aria-expanded={showKoreanKeyboard}
            aria-controls="korean-keyboard-guide"
            onClick={() => setShowKoreanKeyboard((visible) => !visible)}
          >
            <span aria-hidden="true">⌨</span> Bàn phím Hàn
          </button>
          <div className="topbar-meta"><span className="status-dot" /> Bản in A4</div>
        </div>
        {showKoreanKeyboard && (
          <section
            id="korean-keyboard-guide"
            className="korean-keyboard-guide"
            aria-label="Sơ đồ bàn phím tiếng Hàn"
          >
            <div className="keyboard-guide-heading">
              <strong>Bàn phím tiếng Hàn</strong>
              <span>Bố cục 2-set · gõ phím Latin để nhập Hangul</span>
            </div>
            <div className="korean-keyboard">
              {koreanKeyboardRows.map((row, rowIndex) => (
                <div className="korean-keyboard-row" key={rowIndex}>
                  {row.map(([latin, hangul]) => {
                    const character = isKoreanShifted
                      ? shiftedKoreanKeys[latin] ?? hangul
                      : hangul;
                    return (
                    <button
                      type="button"
                      className="korean-key"
                      key={latin}
                      aria-label={`Nhập ${character}, phím ${latin}`}
                      onClick={() => {
                        insertKoreanJamo(character);
                        setIsKoreanShifted(false);
                      }}
                    >
                      <span>{latin}</span>
                      <strong>{character}</strong>
                    </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="korean-keyboard-controls">
              <button
                type="button"
                className={`keyboard-control-button${isKoreanShifted ? ' active' : ''}`}
                aria-pressed={isKoreanShifted}
                onClick={() => setIsKoreanShifted((shifted) => !shifted)}
              >
                Shift
              </button>
              <button
                type="button"
                className="keyboard-control-button keyboard-space-button"
                onClick={insertKoreanSpace}
              >
                Dấu cách
              </button>
              <button
                type="button"
                className="keyboard-control-button keyboard-backspace-button"
                aria-label="Xóa một ký tự tiếng Hàn"
                onClick={removeKoreanCharacter}
              >
                ⌫
              </button>
            </div>
            <p className="keyboard-guide-note" role="status">
              {keyboardNotice}
            </p>
          </section>
        )}
      </header>

      <section className="workspace" id="top">
        <aside className="editor-panel" aria-label="Thông tin đề và danh sách từ vựng">
          <div className="panel-heading">
            <p className="eyebrow">BỘ TẠO ĐỀ HÀN – VIỆT</p>
            <h1>Tạo đề kiểm tra</h1>
            <p className="panel-description">Nhập từ vựng, chọn chiều làm bài rồi in thành PDF.</p>
          </div>

          <label className="field-label" htmlFor="worksheet-title">Tiêu đề đề</label>
          <input
            id="worksheet-title"
            className="title-input korean-vocab-input"
            value={title}
            onFocus={(event) => {
              if (activeKoreanInputRef.current?.input !== event.currentTarget) {
                koreanCompositionRef.current = null;
              }
              activeKoreanInputRef.current = {
                input: event.currentTarget,
                updateValue: setTitle,
              };
              setKeyboardNotice('Đang nhập tiêu đề đề.');
            }}
            onChange={(event) => {
              koreanCompositionRef.current = null;
              setTitle(event.target.value);
            }}
            maxLength={70}
          />
          <label className="field-label duration-label" htmlFor="worksheet-duration">
            Thời gian làm bài (phút)
          </label>
          <input
            id="worksheet-duration"
            className="title-input"
            type="number"
            min={1}
            max={300}
            value={durationMinutes}
            onChange={(event) =>
              setDurationMinutes(event.target.value === '' ? '' : Number(event.target.value))
            }
            onBlur={() =>
              setDurationMinutes((current) =>
                current === '' ? 30 : Math.max(1, current)
              )
            }
          />

          <fieldset className="direction-fieldset">
            <legend>Chiều cần làm</legend>
            <div className="direction-options">
              <button type="button" className={direction === 'ko-vi' ? 'direction-option active' : 'direction-option'} onClick={() => setDirection('ko-vi')} aria-pressed={direction === 'ko-vi'}>
                <span className="option-language">한국어</span>
                <span>Hàn → Việt</span>
              </button>
              <button type="button" className={direction === 'vi-ko' ? 'direction-option active' : 'direction-option'} onClick={() => setDirection('vi-ko')} aria-pressed={direction === 'vi-ko'}>
                <span className="option-language">Tiếng Việt</span>
                <span>Việt → Hàn</span>
              </button>
              <button type="button" className={direction === 'mixed' ? 'direction-option active' : 'direction-option'} onClick={() => setDirection('mixed')} aria-pressed={direction === 'mixed'}>
                <span className="option-language">가 ⇄ A</span>
                <span>Trộn hai chiều</span>
              </button>
            </div>
          </fieldset>

          <div className="vocabulary-heading">
            <div>
              <h2>Từ vựng</h2>
              <p>{words.length} mục sẽ được đưa vào đề</p>
            </div>
            <div className="vocabulary-actions">
              <button type="button" className="shuffle-button" onClick={shuffleQuestions} disabled={words.length < 2} title="Xáo trộn thứ tự câu">
                <span aria-hidden="true">⤮</span> Xáo đề
              </button>
              <button type="button" className="add-row-button" onClick={addRow}>
                <span aria-hidden="true">+</span> Thêm từ
              </button>
            </div>
          </div>

          <div className="vocabulary-list">
            {rows.map((row, index) => (
              <div className="vocabulary-row" key={row.id}>
                <span className="row-number">{String(index + 1).padStart(2, '0')}</span>
                <label className="vocab-input-wrap">
                  <span>한국어</span>
                  <input
                    className="korean-vocab-input"
                    value={row.ko}
                    onFocus={(event) => {
                      if (activeKoreanInputRef.current?.input !== event.currentTarget) {
                        koreanCompositionRef.current = null;
                      }
                      activeKoreanInputRef.current = {
                        input: event.currentTarget,
                        updateValue: (value) => updateRow(row.id, 'ko', value),
                      };
                      setKeyboardNotice(`Đang nhập ở ô tiếng Hàn dòng ${index + 1}.`);
                    }}
                    onChange={(event) => {
                      koreanCompositionRef.current = null;
                      updateRow(row.id, 'ko', event.target.value);
                    }}
                    placeholder="안녕하세요"
                    aria-label={`Từ tiếng Hàn dòng ${index + 1}`}
                    disabled={
                      direction === 'vi-ko' ||
                      (direction === 'mixed' && Boolean(row.vi.trim()) && !row.ko.trim())
                    }
                  />
                </label>
                <label className="vocab-input-wrap">
                  <span>베트남어</span>
                  <input
                    value={row.vi}
                    onChange={(event) => updateRow(row.id, 'vi', event.target.value)}
                    placeholder="xin chào"
                    aria-label={`Nghĩa tiếng Việt dòng ${index + 1}`}
                    disabled={
                      direction === 'ko-vi' ||
                      (direction === 'mixed' && Boolean(row.ko.trim()) && !row.vi.trim())
                    }
                  />
                </label>
                <div className="row-actions">
                  <button type="button" className="row-action-button" onClick={() => moveQuestion(row.id, -1)} disabled={words.findIndex((word) => word.id === row.id) <= 0} aria-label={`Đưa câu ${index + 1} lên`} title="Đưa câu lên">↑</button>
                  <button type="button" className="row-action-button" onClick={() => moveQuestion(row.id, 1)} disabled={words.findIndex((word) => word.id === row.id) < 0 || words.findIndex((word) => word.id === row.id) === words.length - 1} aria-label={`Đưa câu ${index + 1} xuống`} title="Đưa câu xuống">↓</button>
                  <button type="button" className="row-action-button remove-row-button" onClick={() => removeRow(row.id)} aria-label={`Xóa dòng ${index + 1}`} title="Xóa dòng">×</button>
                </div>
              </div>
            ))}
          </div>

          <div className="sentence-heading">
            <div>
              <h2>Câu dài</h2>
              <p>{sentences.length} câu viết bằng tiếng Hàn</p>
            </div>
            <div className="vocabulary-actions">
              <button
                type="button"
                className="shuffle-button"
                onClick={shuffleSentences}
                disabled={sentences.length < 2}
                title="Xáo trộn thứ tự câu"
              >
                <span aria-hidden="true">⤮</span> Xáo câu
              </button>
              <button type="button" className="add-row-button" onClick={addSentence}>
                <span aria-hidden="true">+</span> Thêm câu
              </button>
            </div>
          </div>

          <div className="sentence-list">
            {sentenceRows.map((row, index) => (
              <div className="sentence-row" key={row.id}>
                <span className="sentence-number">{String(index + 1).padStart(2, '0')}</span>
                <textarea
                  value={row.vi}
                  onChange={(event) => updateSentence(row.id, event.target.value)}
                  placeholder="Ví dụ: Tôi muốn ăn gì?"
                  aria-label={`Câu tiếng Việt ${index + 1}`}
                  rows={2}
                />
                <button
                  type="button"
                  className="sentence-remove"
                  onClick={() => removeSentence(row.id)}
                  aria-label={`Xóa câu ${index + 1}`}
                  title="Xóa câu"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="print-button"
            onClick={downloadWorksheetPdf}
            disabled={!hasContent || isGeneratingPdf}
          >
            <span className="print-icon" aria-hidden="true">▤</span>
            {isGeneratingPdf ? 'Đang tạo PDF...' : 'Tải PDF'}
          </button>
          {!isMobileDevice() && (
            <button
              type="button"
              className="secondary-print-button"
              onClick={printWorksheet}
              disabled={!hasContent}
            >
              In đề / Lưu PDF (hộp thoại máy in)
            </button>
          )}
          {isZaloWebView() && (
            <div className="zalo-download-note">
              <strong>Liên kết đang mở trong Zalo</strong>
              <span>Để tải PDF ổn định, hãy mở trang bằng Chrome hoặc Safari.</span>
              <button type="button" onClick={copySiteLink}>
                {linkCopied ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}
              </button>
            </div>
          )}
          <p className="print-note" role="status">
            {pdfMessage ||
              (isMobileDevice()
                ? 'Trên điện thoại, bấm Tải PDF để tạo file trực tiếp.'
                : 'Bấm Tải PDF để tự đặt tên và tải file, không cần nhập tên thủ công.')}
          </p>
        </aside>

        <section className="preview-panel" aria-label="Xem trước đề in">
          <div className="preview-toolbar">
            <div>
              <p className="eyebrow">XEM TRƯỚC BẢN IN</p>
              <h2>Đề của bạn</h2>
            </div>
            <span className="page-count">{totalPreviewPages} trang</span>
          </div>

          {hasContent ? (
            <div className="document-stack" ref={documentStackRef}>
              {pages.map((pageRows, pageIndex) => (
                <article
                  className="paper-page"
                  data-layout-page-kind="vocabulary"
                  data-layout-has-sentences={
                    pageIndex === pages.length - 1 &&
                    sentencesOnVocabularyPage > 0
                      ? 'true'
                      : 'false'
                  }
                  key={pageIndex}
                >
                  <WorksheetHeader
                    title={title}
                    durationMinutes={worksheetDuration}
                    totalPoints={totalPoints}
                  />
                  <div className="section-heading">
                    <h3>PHẦN 1. TỪ VỰNG</h3>
                    <span>
                      Điền phần còn thiếu vào ô trống. ({(words.length * 0.5).toLocaleString('vi-VN')} điểm, 0,5 điểm/ô)
                    </span>
                  </div>
                  <table className="worksheet-table compact-vocabulary-table">
                    <thead>
                      <tr>
                        <th className="number-column"><span className="table-heading-label">STT</span></th>
                        <th><span className="table-heading-label">TIẾNG HÀN</span></th>
                        <th><span className="table-heading-label">TIẾNG VIỆT</span></th>
                        <th className="number-column"><span className="table-heading-label">STT</span></th>
                        <th><span className="table-heading-label">TIẾNG HÀN</span></th>
                        <th><span className="table-heading-label">TIẾNG VIỆT</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from(
                        { length: Math.ceil(pageRows.length / PAIRS_PER_ROW) },
                        (_, rowIndex) => {
                          const pairRows = pageRows.slice(
                            rowIndex * PAIRS_PER_ROW,
                            (rowIndex + 1) * PAIRS_PER_ROW
                          );
                          return (
                            <tr key={rowIndex}>
                              {pairRows.flatMap((row, pairIndex) => {
                                const rowDirection = direction === 'mixed'
                                  ? (row.vi.trim() && !row.ko.trim() ? 'vi-ko' : 'ko-vi')
                                  : direction;
                                const wordNumber =
                                  pageIndex * wordPageSize +
                                  rowIndex * PAIRS_PER_ROW +
                                  pairIndex +
                                  1;
                                return [
                                  <td className="number-column" key={`${row.id}-number`}>
                                    <span className="word-number">{wordNumber}</span>
                                  </td>,
                                  <td key={`${row.id}-ko`}>
                                    {rowDirection === 'ko-vi'
                                      ? <span className="worksheet-word" lang="ko">{row.ko}</span>
                                      : <span className="answer-line" />}
                                  </td>,
                                  <td key={`${row.id}-vi`}>
                                    {rowDirection === 'vi-ko'
                                      ? <span className="worksheet-word" lang="vi">{row.vi}</span>
                                      : <span className="answer-line" />}
                                  </td>,
                                ];
                              })}
                              {pairRows.length === 1 && (
                                <>
                                  <td className="number-column" aria-hidden="true" />
                                  <td aria-hidden="true" />
                                  <td aria-hidden="true" />
                                </>
                              )}
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                  {pageIndex === pages.length - 1 && sentencesOnVocabularyPage > 0 && (
                    <section className="inline-sentence-section">
                      <div className="section-heading">
                        <h3>PHẦN 2. VIẾT CÂU BẰNG TIẾNG HÀN</h3>
                        <span>
                          Dịch các câu sau sang tiếng Hàn. ({(sentences.length * 0.5).toLocaleString('vi-VN')} điểm, 0,5 điểm/câu)
                        </span>
                      </div>
                      <div className="sentence-answer-list inline">
                        {sentences.slice(0, sentencesOnVocabularyPage).map((sentence, sentenceIndex) => (
                          <div className="sentence-answer" key={sentence.id}>
                            <div className="sentence-prompt">
                              <span className="sentence-number-label">
                                {String(sentenceIndex + 1).padStart(2, '0')}
                              </span>
                              <span className="sentence-text">{preserveSentenceLineBreaks(sentence.vi)}</span>
                            </div>
                            <div className="sentence-korean-line" />
                            <div className="sentence-korean-line" />
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                  <footer className="paper-footer">
                    <span>Du học cùng Alpha · Tiếng Hàn / Tiếng Việt</span>
                    <span>
                      Mã đề KR-01
                      {totalPreviewPages > 1 ? ` · ${pageIndex + 1} / ${totalPreviewPages}` : ''}
                    </span>
                  </footer>
                </article>
              ))}
              {remainingSentencePages.map((pageSentences, sentencePageIndex) => (
                <article
                  className="paper-page sentence-page"
                  data-layout-page-kind="sentences"
                  key={`sentence-${sentencePageIndex}`}
                >
                  <WorksheetHeader
                    title={title}
                    durationMinutes={worksheetDuration}
                    totalPoints={totalPoints}
                  />
                  <div className="section-heading">
                    <h3>PHẦN 2. VIẾT CÂU BẰNG TIẾNG HÀN</h3>
                    <span>
                      Dịch các câu sau sang tiếng Hàn. ({(sentences.length * 0.5).toLocaleString('vi-VN')} điểm, 0,5 điểm/câu)
                    </span>
                  </div>
                  <div className="sentence-answer-list">
                    {pageSentences.map((sentence, sentenceIndex) => {
                      const sentenceNumber =
                        sentencesOnVocabularyPage +
                        sentencePageIndex * sentencePageSize +
                        sentenceIndex +
                        1;
                      return (
                        <div className="sentence-answer" key={sentence.id}>
                          <div className="sentence-prompt">
                            <span className="sentence-number-label">
                              {String(sentenceNumber).padStart(2, '0')}
                            </span>
                            <span className="sentence-text">{preserveSentenceLineBreaks(sentence.vi)}</span>
                          </div>
                          <div className="sentence-korean-line" />
                          <div className="sentence-korean-line" />
                        </div>
                      );
                    })}
                  </div>
                  <footer className="paper-footer">
                    <span>Du học cùng Alpha · Tiếng Hàn / Tiếng Việt</span>
                    <span>
                      Mã đề KR-01
                      {totalPreviewPages > 1
                        ? ` · ${pages.length + sentencePageIndex + 1} / ${totalPreviewPages}`
                        : ''}
                    </span>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-preview">
              <div className="empty-mark">가</div>
              <h3>Đề in sẽ xuất hiện ở đây</h3>
              <p>Nhập một cặp từ Hàn – Việt để bắt đầu tạo đề.</p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
