import { useState } from 'react';

type Direction = 'ko-vi' | 'vi-ko' | 'mixed';
type VocabularyRow = { id: number; ko: string; vi: string };

const ROWS_PER_PAGE = 12;
const emptyRows = Array.from({ length: 8 }, (_, id) => ({ id, ko: '', vi: '' }));

export default function App() {
  const [rows, setRows] = useState<VocabularyRow[]>(emptyRows);
  const [nextId, setNextId] = useState(emptyRows.length);
  const [direction, setDirection] = useState<Direction>('ko-vi');
  const [title, setTitle] = useState('Đề kiểm tra từ vựng tiếng Hàn');

  const words = rows.filter((row) => row.ko.trim() || row.vi.trim());
  const pages = Array.from({ length: Math.ceil(words.length / ROWS_PER_PAGE) }, (_, page) =>
    words.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE)
  );

  const printWorksheet = () => {
    const originalTitle = document.title;
    document.title = `de_vowis1_${crypto.randomUUID()}`;
    window.addEventListener(
      'afterprint',
      () => {
        document.title = originalTitle;
      },
      { once: true }
    );
    window.print();
  };

  const updateRow = (id: number, field: 'ko' | 'vi', value: string) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const addRow = () => {
    setRows((current) => [...current, { id: nextId, ko: '', vi: '' }]);
    setNextId((current) => current + 1);
  };

  const removeRow = (id: number) => {
    setRows((current) => current.filter((row) => row.id !== id));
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
        <div className="topbar-meta"><span className="status-dot" /> Bản in A4</div>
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
            className="title-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={70}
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
                  <input value={row.ko} onChange={(event) => updateRow(row.id, 'ko', event.target.value)} placeholder="안녕하세요" aria-label={`Từ tiếng Hàn dòng ${index + 1}`} disabled={direction === 'mixed' && Boolean(row.vi.trim()) && !row.ko.trim()} />
                </label>
                <label className="vocab-input-wrap">
                  <span>TIẾNG VIỆT</span>
                  <input value={row.vi} onChange={(event) => updateRow(row.id, 'vi', event.target.value)} placeholder="xin chào" aria-label={`Nghĩa tiếng Việt dòng ${index + 1}`} disabled={direction === 'mixed' && Boolean(row.ko.trim()) && !row.vi.trim()} />
                </label>
                <div className="row-actions">
                  <button type="button" className="row-action-button" onClick={() => moveQuestion(row.id, -1)} disabled={words.findIndex((word) => word.id === row.id) <= 0} aria-label={`Đưa câu ${index + 1} lên`} title="Đưa câu lên">↑</button>
                  <button type="button" className="row-action-button" onClick={() => moveQuestion(row.id, 1)} disabled={words.findIndex((word) => word.id === row.id) < 0 || words.findIndex((word) => word.id === row.id) === words.length - 1} aria-label={`Đưa câu ${index + 1} xuống`} title="Đưa câu xuống">↓</button>
                  <button type="button" className="row-action-button remove-row-button" onClick={() => removeRow(row.id)} aria-label={`Xóa dòng ${index + 1}`} title="Xóa dòng">×</button>
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="print-button" onClick={printWorksheet} disabled={words.length === 0}>
            <span className="print-icon" aria-hidden="true">▤</span>
            In đề / Lưu PDF
          </button>
          <p className="print-note">Trên điện thoại, mở bằng Safari/Chrome rồi chọn In hoặc Lưu PDF.</p>
        </aside>

        <section className="preview-panel" aria-label="Xem trước đề in">
          <div className="preview-toolbar">
            <div>
              <p className="eyebrow">XEM TRƯỚC BẢN IN</p>
              <h2>Đề của bạn</h2>
            </div>
            <span className="page-count">{pages.length || 1} trang</span>
          </div>

          {pages.length > 0 ? (
            <div className="document-stack">
              {pages.map((pageRows, pageIndex) => (
                <article className="paper-page" key={pageIndex}>
                  <div className="paper-kicker">DU HỌC CÙNG ALPHA <span>•</span> KOREAN / VIETNAMESE</div>
                  <h2 className="paper-title">{title || 'Đề kiểm tra từ vựng tiếng Hàn'}</h2>
                  <div className="worksheet-meta">
                    <div className="student-details">
                      <span>Họ và tên: <i /></span>
                      <span>Lớp: <i /></span>
                      <span>Ngày: <i /></span>
                    </div>
                    <div className="score-box" aria-label="Ô ghi điểm">
                      <span className="score-label">ĐIỂM</span>
                      <span className="score-value" />
                    </div>
                  </div>
                  <table className="worksheet-table">
                    <thead><tr><th className="number-column">STT</th><th>TIẾNG HÀN</th><th>TIẾNG VIỆT</th></tr></thead>
                    <tbody>
                      {pageRows.map((row, rowIndex) => {
                        const wordIndex = pageIndex * ROWS_PER_PAGE + rowIndex;
                        const rowDirection = direction === 'mixed'
                          ? (row.vi.trim() && !row.ko.trim() ? 'vi-ko' : 'ko-vi')
                          : direction;
                        return (
                          <tr key={row.id}>
                            <td className="number-column">{String(wordIndex + 1).padStart(2, '0')}</td>
                            <td>{rowDirection === 'ko-vi' ? row.ko : <span className="answer-line" />}</td>
                            <td>{rowDirection === 'vi-ko' ? row.vi : <span className="answer-line" />}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <footer className="paper-footer"><span>Chúc bạn làm bài tốt!</span><span>{pageIndex + 1} / {pages.length}</span></footer>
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
