import { useEffect, useMemo, useState } from 'react';
import { Printer, RotateCcw, Search, X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const EMPTY_TERMS = [];

const getErrorMessage = (error) =>
  error.response?.data?.detail || error.message || 'Không thể tải thống kê khảo sát.';

export default function StudentStatsPage() {
  const [summary, setSummary] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('all');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      axiosClient.get('/student/stats/summary'),
      axiosClient.get('/student/profile'),
    ])
      .then(([statsRes, profRes]) => {
        if (!active) return;
        if (statsRes.status !== 'fulfilled') {
          throw statsRes.reason || new Error('Không thể tải thống kê khảo sát.');
        }
        const data = statsRes.value;
        const result = data?.data || data;
        if (!result || !Array.isArray(result.theo_hocky)) {
          throw new Error('Dữ liệu thống kê học kỳ không hợp lệ.');
        }
        setSummary(result);

        if (profRes.status === 'fulfilled' && profRes.value) {
          const p = profRes.value?.data || profRes.value;
          if (p) setProfile(p);
        }
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const terms = summary?.theo_hocky ?? EMPTY_TERMS;
  const filteredTerms = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase('vi');
    return terms.filter((term) => {
      if (selectedTerm !== 'all' && String(term.mahocky) !== selectedTerm) return false;
      if (!query) return true;
      return `${term.tenhocky} ${term.namhoc}`.toLocaleLowerCase('vi').includes(query);
    });
  }, [terms, searchTerm, selectedTerm]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedTerm('all');
  };

  const handleExportCertificate = (term) => {
    const certificateWindow = window.open('', '_blank', 'width=960,height=640');
    if (!certificateWindow) {
      window.alert('Trình duyệt đang chặn cửa sổ xuất chứng nhận. Vui lòng cho phép cửa sổ bật lên.');
      return;
    }

    const printDocument = certificateWindow.document;
    printDocument.title = `Chứng nhận hoàn thành khảo sát - ${term.tenhocky}`;

    const pct = Math.min(100, Math.max(0, Number(term.tyle_hoanthanh || 0)));
    const studentName = (profile?.tennguoidung || 'SINH VIÊN').toLocaleUpperCase('vi');
    const studentCode = profile?.manguoidung || '—';
    const classCode = profile?.malop || '—';
    const facultyName = profile?.tenkhoa || '';

    const style = printDocument.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 36px 24px;
        background: #f4faf6;
        color: #0b3b2c;
        font-family: "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .toolbar {
        max-width: 820px;
        margin: 0 auto 16px;
        display: flex;
        justify-content: flex-end;
      }
      .print-btn {
        border: none;
        background: #167a59;
        color: #ffffff;
        padding: 9px 18px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .print-btn:hover { background: #116146; }
      .cert {
        max-width: 820px;
        margin: 0 auto;
        background: #fbfdfb;
        border: 2px solid #cbe9d9;
        border-radius: 16px;
        padding: 40px 44px 32px;
        text-align: center;
        box-shadow: 0 10px 30px rgba(11, 59, 44, 0.08);
      }
      .cert-title {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 25px;
        font-weight: 700;
        letter-spacing: 0.03em;
        color: #167a59;
        text-transform: uppercase;
      }
      .divider-top {
        width: 58%;
        height: 1.5px;
        margin: 14px auto 22px;
        background: #167a59;
        opacity: 0.55;
      }
      .intro-label {
        margin: 0;
        font-size: 14px;
        color: #334155;
      }
      .student-name {
        margin: 8px 0 10px;
        font-size: 30px;
        font-weight: 800;
        letter-spacing: 0.02em;
        color: #0b3b2c;
      }
      .student-meta {
        margin: 0;
        font-size: 14px;
        color: #334155;
      }
      .student-meta strong { color: #0b3b2c; }
      .faculty-line {
        margin: 5px 0 14px;
        font-size: 14px;
        font-weight: 700;
        color: #0b3b2c;
      }
      .desc-line {
        margin: 0 0 24px;
        font-size: 14px;
        color: #1e293b;
      }
      .summary-box {
        display: grid;
        grid-template-columns: 1fr 1.6fr 1fr;
        align-items: center;
        background: #e5f4ec;
        border: 1.5px solid #cbe9d9;
        border-radius: 14px;
        padding: 18px 16px;
        text-align: left;
      }
      .col-1 {
        text-align: center;
        padding: 0 14px;
        border-right: 1px solid #cbe9d9;
      }
      .col-1-label {
        font-size: 12px;
        font-weight: 700;
        color: #167a59;
        letter-spacing: 0.03em;
      }
      .col-1-num {
        margin: 2px 0;
        font-size: 30px;
        font-weight: 800;
        color: #167a59;
        line-height: 1.15;
      }
      .col-1-sub {
        font-size: 12px;
        color: #334155;
      }
      .col-2 {
        padding: 0 22px;
        border-right: 1px solid #cbe9d9;
      }
      .col-2-label {
        font-size: 13px;
        color: #1e293b;
        margin-bottom: 10px;
      }
      .col-2-label strong { color: #0b3b2c; }
      .bar-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .bar-track {
        flex: 1;
        height: 12px;
        background: #ffffff;
        border: 1px solid #cbe9d9;
        border-radius: 999px;
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        width: ${pct}%;
        background: #167a59;
        border-radius: 999px;
      }
      .pct-pill {
        background: #167a59;
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .col-3 {
        padding: 0 14px 0 20px;
        font-size: 13px;
        line-height: 1.8;
        color: #334155;
      }
      .col-3 strong { color: #0b3b2c; }
      .cert-footer {
        margin-top: 20px;
        font-size: 11.5px;
        color: #64748b;
      }
      @media print {
        body { background: #ffffff; padding: 12px; }
        .toolbar { display: none; }
        .cert { box-shadow: none; }
      }
    `;
    printDocument.head.appendChild(style);

    const toolbar = printDocument.createElement('div');
    toolbar.className = 'toolbar';
    const printBtn = printDocument.createElement('button');
    printBtn.type = 'button';
    printBtn.className = 'print-btn';
    printBtn.textContent = 'In / Lưu PDF';
    printBtn.onclick = () => certificateWindow.print();
    toolbar.appendChild(printBtn);
    printDocument.body.appendChild(toolbar);

    const cert = printDocument.createElement('main');
    cert.className = 'cert';

    const title = printDocument.createElement('h1');
    title.className = 'cert-title';
    title.textContent = 'CHỨNG NHẬN HOÀN THÀNH KHẢO SÁT MÔN HỌC';
    cert.appendChild(title);

    const d1 = printDocument.createElement('div');
    d1.className = 'divider-top';
    cert.appendChild(d1);

    const intro = printDocument.createElement('p');
    intro.className = 'intro-label';
    intro.textContent = 'Sinh viên';
    cert.appendChild(intro);

    const nameEl = printDocument.createElement('h2');
    nameEl.className = 'student-name';
    nameEl.textContent = studentName;
    cert.appendChild(nameEl);

    const metaEl = printDocument.createElement('p');
    metaEl.className = 'student-meta';
    metaEl.append('Mã số sinh viên: ');
    const codeB = printDocument.createElement('strong');
    codeB.textContent = studentCode;
    metaEl.append(codeB, '   •   Lớp: ');
    const lopB = printDocument.createElement('strong');
    lopB.textContent = classCode;
    metaEl.appendChild(lopB);
    cert.appendChild(metaEl);

    if (facultyName) {
      const facEl = printDocument.createElement('p');
      facEl.className = 'faculty-line';
      facEl.textContent = facultyName;
      cert.appendChild(facEl);
    }

    const desc = printDocument.createElement('p');
    desc.className = 'desc-line';
    desc.textContent =
      term.chuahoanthanh === 0 && term.tong_duocgiao > 0
        ? 'Đã hoàn thành khảo sát lấy ý kiến phản hồi về hoạt động giảng dạy và môn học'
        : 'Đã tham gia khảo sát lấy ý kiến phản hồi về hoạt động giảng dạy và môn học';
    cert.appendChild(desc);

    const box = printDocument.createElement('div');
    box.className = 'summary-box';

    // Cột 1
    const col1 = printDocument.createElement('div');
    col1.className = 'col-1';
    const c1l = printDocument.createElement('div');
    c1l.className = 'col-1-label';
    c1l.textContent = 'ĐÃ HOÀN THÀNH';
    const c1n = printDocument.createElement('div');
    c1n.className = 'col-1-num';
    c1n.textContent = `${term.dahoanthanh} / ${term.tong_duocgiao}`;
    const c1s = printDocument.createElement('div');
    c1s.className = 'col-1-sub';
    c1s.textContent = 'khảo sát môn học';
    col1.append(c1l, c1n, c1s);

    // Cột 2
    const col2 = printDocument.createElement('div');
    col2.className = 'col-2';
    const c2l = printDocument.createElement('div');
    c2l.className = 'col-2-label';
    c2l.append('Tỷ lệ hoàn thành: ');
    const c2b = printDocument.createElement('strong');
    c2b.textContent = `${pct}%`;
    c2l.appendChild(c2b);

    const barRow = printDocument.createElement('div');
    barRow.className = 'bar-row';
    const track = printDocument.createElement('div');
    track.className = 'bar-track';
    const fill = printDocument.createElement('div');
    fill.className = 'bar-fill';
    track.appendChild(fill);
    const pill = printDocument.createElement('span');
    pill.className = 'pct-pill';
    pill.textContent = `${pct}%`;
    barRow.append(track, pill);
    col2.append(c2l, barRow);

    // Cột 3
    const col3 = printDocument.createElement('div');
    col3.className = 'col-3';
    const termRow = printDocument.createElement('div');
    termRow.append('Học kỳ: ');
    const termB = printDocument.createElement('strong');
    termB.textContent = term.tenhocky;
    termRow.appendChild(termB);
    const yearRow = printDocument.createElement('div');
    yearRow.append('Niên khóa: ');
    const yearB = printDocument.createElement('strong');
    yearB.textContent = term.namhoc;
    yearRow.appendChild(yearB);
    col3.append(termRow, yearRow);

    box.append(col1, col2, col3);
    cert.appendChild(box);

    const footer = printDocument.createElement('p');
    footer.className = 'cert-footer';
    footer.textContent = `Trường Kỹ thuật và Công nghệ – Đại học Trà Vinh • Xuất ${new Intl.DateTimeFormat(
      'vi-VN',
      { dateStyle: 'long', timeStyle: 'short' }
    ).format(new Date())}`;
    cert.appendChild(footer);

    printDocument.body.appendChild(cert);

    certificateWindow.focus();
    certificateWindow.setTimeout(() => {
      certificateWindow.print();
    }, 250);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* BỘ LỌC */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Tìm học kỳ
            </label>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Tên học kỳ hoặc năm học..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-8 text-xs text-[#0B3B2C] outline-none transition placeholder:text-slate-400 focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Xóa nội dung tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Học kỳ
            </label>
            <select
              value={selectedTerm}
              onChange={(event) => setSelectedTerm(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30"
            >
              <option value="all">Tất cả học kỳ</option>
              {terms.map((term) => (
                <option key={term.mahocky} value={String(term.mahocky)}>
                  {term.tenhocky} ({term.namhoc})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Tìm thấy{' '}
            <strong className="text-[#0B3B2C]">{filteredTerms.length} học kỳ</strong>
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 self-end rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:self-center"
          >
            <RotateCcw size={13} className="text-slate-500" />
            <span>Đặt lại bộ lọc</span>
          </button>
        </div>
      </div>

      {/* BẢNG TỔNG HỢP */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Đang tải thống kê khảo sát...
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-rose-700">Không thể tải thống kê</p>
            <p className="mt-1 text-xs text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}
              className="mt-3 rounded-lg bg-[#167A59] px-3 py-2 text-xs font-semibold text-white hover:bg-[#116146]"
            >
              Thử lại
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3.5">Học kỳ</th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-center">Tổng số môn</th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-center">Đã hoàn thành</th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-center">Chưa hoàn thành</th>
                  <th className="min-w-48 px-5 py-3.5">Tỷ lệ hoàn thành</th>
                  <th className="whitespace-nowrap px-5 py-3.5 text-center">Chứng nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTerms.map((term) => (
                  <tr key={term.mahocky} className="transition hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-5 py-4">
                      <p className="font-bold text-[#0B3B2C]">{term.tenhocky}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Năm học {term.namhoc}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-center font-semibold text-[#0B3B2C]">
                      {term.tong_duocgiao}
                    </td>
                    <td className="px-5 py-4 text-center font-semibold text-emerald-700">
                      {term.dahoanthanh}
                    </td>
                    <td className="px-5 py-4 text-center font-semibold text-amber-700">
                      {term.chuahoanthanh}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
                          role="progressbar"
                          aria-valuenow={term.tyle_hoanthanh}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(0, term.tyle_hoanthanh))}%`,
                            }}
                          />
                        </div>
                        <span className="w-12 text-right font-bold text-[#0B3B2C]">
                          {term.tyle_hoanthanh}%
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleExportCertificate(term)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#167A59] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#116146]"
                        title={`Xuất chứng nhận thống kê ${term.tenhocky}`}
                      >
                        <Printer size={13} />
                        Xuất chứng nhận
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredTerms.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Không có dữ liệu học kỳ phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Hiển thị {filteredTerms.length} / {terms.length} học kỳ
          </div>
        )}
      </div>
    </div>
  );
}
