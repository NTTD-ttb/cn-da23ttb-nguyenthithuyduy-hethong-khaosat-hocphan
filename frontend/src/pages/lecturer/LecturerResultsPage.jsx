import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  TrendingDown,
} from 'lucide-react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import axiosClient from '../../api/axiosClient';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const SENTIMENT_COLORS = {
  'Tích cực': '#10b981',
  'Trung tính': '#f59e0b',
  'Tiêu cực': '#ef4444',
};

function Panel({ title, subtitle, rightSlot, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#0B3B2C]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {rightSlot}
      </div>
      {children}
    </section>
  );
}

export default function LecturerResultsPage() {
  const [searchParams] = useSearchParams();

  const [terms, setTerms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedTerm, setSelectedTerm] = useState(searchParams.get('mahocky') || '');
  const [selectedCourse, setSelectedCourse] = useState(searchParams.get('mahocphan') || '');

  const [overview, setOverview] = useState(null);

  const [loadingOverview, setLoadingOverview] = useState(true);

  const [aiResult, setAiResult] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    Promise.allSettled([
      axiosClient.get('/lecturer/terms'),
      axiosClient.get('/lecturer/courses'),
    ]).then(([tRes, cRes]) => {
      if (tRes.status === 'fulfilled') {
        setTerms(Array.isArray(tRes.value) ? tRes.value : tRes.value?.data || []);
      }
      if (cRes.status === 'fulfilled') {
        setCourses(Array.isArray(cRes.value) ? cRes.value : cRes.value?.data || []);
      }
    });
  }, []);

  const filteredCourseOptions = useMemo(() => {
    if (!selectedTerm) return courses;
    return courses.filter((c) => String(c.mahocky) === selectedTerm);
  }, [courses, selectedTerm]);

  useEffect(() => {
    let active = true;
    setLoadingOverview(true);
    setAiResult(null);
    setAiError('');

    const params = {};
    if (selectedTerm) params.mahocky = selectedTerm;
    if (selectedCourse) params.mahocphan = selectedCourse;

    axiosClient
      .get('/lecturer/results/overview', { params })
      .then((res) => {
        if (active) setOverview(res?.data || res);
      })
      .catch((err) => {
        console.error('Lỗi tải tổng quan kết quả:', err);
        if (active) setOverview(null);
      })
      .finally(() => {
        if (active) setLoadingOverview(false);
      });

    return () => {
      active = false;
    };
  }, [selectedTerm, selectedCourse]);

  const handleGenerateAi = async () => {
    setLoadingAi(true);
    setAiError('');
    try {
      const res = await axiosClient.post('/lecturer/results/ai-recommendations', {
        mahocky: selectedTerm || null,
        mahocphan: selectedCourse || null,
      });
      setAiResult(res?.data || res);
    } catch (err) {
      setAiError(err.response?.data?.detail || 'Không thể tạo gợi ý cải thiện lúc này.');
    } finally {
      setLoadingAi(false);
    }
  };

  // --- HELPERS NHÓM TIÊU CHÍ (PHẦN A & B) VÀ KHỐI LƯỢNG (PHẦN C) ---
  const groupScores = overview?.nhom_tieuchi || [];
  const groupedSections = useMemo(() => {
    const map = new Map();
    for (const item of groupScores) {
      const sectionName = item.phan || 'Khác';
      if (!map.has(sectionName)) {
        map.set(sectionName, []);
      }
      map.get(sectionName).push(item);
    }
    return Array.from(map.entries()).map(([phan, items]) => {
      const totalWeighted = items.reduce((acc, it) => acc + it.diem_tb * it.soluot_danhgia, 0);
      const totalVotes = items.reduce((acc, it) => acc + it.soluot_danhgia, 0);
      const avg = totalVotes > 0 ? totalWeighted / totalVotes : 0;
      return { phan, items, avg, totalVotes };
    });
  }, [groupScores]);

  const getScoreBarClass = (score) => {
    if (score >= 4.5) return 'bg-[#167A59]';
    if (score >= 3.5) return 'bg-emerald-500';
    if (score >= 2.5) return 'bg-amber-500';
    if (score >= 1.5) return 'bg-orange-500';
    return 'bg-rose-500';
  };

  const workloads = overview?.khoiluong_hoctap || [];
  const groupedWorkloads = useMemo(() => {
    const map = new Map();
    for (const item of workloads) {
      const sectionName = item.phan || 'Đánh giá thời lượng học tập';
      if (!map.has(sectionName)) {
        map.set(sectionName, []);
      }
      map.get(sectionName).push(item);
    }
    return Array.from(map.entries()).map(([phan, items]) => ({ phan, items }));
  }, [workloads]);

  const DONGY_LEVELS = [
    { muc: 1, short: '1. Hoàn toàn không đồng ý', color: '#ef4444' },
    { muc: 2, short: '2. Không đồng ý', color: '#f97316' },
    { muc: 3, short: '3. Phân vân', color: '#f59e0b' },
    { muc: 4, short: '4. Đồng ý', color: '#10b981' },
    { muc: 5, short: '5. Hoàn toàn đồng ý', color: '#167A59' },
  ];

  const WORKLOAD_LEVELS = [
    { muc: 1, short: '1. Quá ít', color: '#0ea5e9' },
    { muc: 2, short: '2. Hơi ít', color: '#A7F3D0' },
    { muc: 3, short: '3. Phù hợp', color: '#10b981' },
    { muc: 4, short: '4. Hơi nhiều', color: '#f59e0b' },
    { muc: 5, short: '5. Quá nhiều', color: '#ef4444' },
  ];

  const sentiments = overview?.phanbo_camxuc || [];
  const totalNlpCount = overview?.da_phantich_nlp || 0;

  const centerTextPlugin = useMemo(
    () => ({
      id: 'centerNlpCounter',
      beforeDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chartArea) return;
        const centerX = (chartArea.left + chartArea.right) / 2;
        const centerY = (chartArea.top + chartArea.bottom) / 2;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0B3B2C';
        ctx.font = '800 24px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText(String(totalNlpCount), centerX, centerY - 8);
        ctx.fillStyle = '#64748b';
        ctx.font = '500 11px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('nhận xét', centerX, centerY + 12);
        ctx.restore();
      },
    }),
    [totalNlpCount]
  );

  const doughnutData = {
    labels: sentiments.map((s) => s.tencamxuc),
    datasets: [
      {
        data: sentiments.map((s) => s.soluong),
        backgroundColor: sentiments.map((s) => SENTIMENT_COLORS[s.tencamxuc] || '#94a3b8'),
        borderColor: '#ffffff',
        borderWidth: 3,
      },
    ],
  };
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0B3B2C',
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label(ctx) {
            const item = sentiments[ctx.dataIndex];
            return ` ${item?.tencamxuc}: ${item?.soluong || 0} nhận xét (${item?.tyle || 0}%)`;
          },
        },
      },
    },
  };

  const topics = overview?.chude_camxuc || [];
  const topicChartData = {
    labels: topics.map((t) => t.tenchude),
    datasets: [
      { label: 'Tích cực', data: topics.map((t) => t.tichcuc), backgroundColor: '#10b981', borderRadius: 4, maxBarThickness: 22 },
      { label: 'Trung tính', data: topics.map((t) => t.trungtinh), backgroundColor: '#f59e0b', borderRadius: 4, maxBarThickness: 22 },
      { label: 'Tiêu cực', data: topics.map((t) => t.tieucuc), backgroundColor: '#ef4444', borderRadius: 4, maxBarThickness: 22 },
    ],
  };
  const topicChartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, padding: 14, font: { size: 11 } } },
      tooltip: {
        backgroundColor: '#0B3B2C',
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f7' } },
      y: { stacked: true, grid: { display: false } },
    },
  };

  return (
    <div className="space-y-6 pb-10">
      {/* BỘ LỌC KẾT QUẢ */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Học kỳ</span>
            <select
              value={selectedTerm}
              onChange={(e) => {
                setSelectedTerm(e.target.value);
                setSelectedCourse('');
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30 cursor-pointer"
            >
              <option value="">Tất cả học kỳ</option>
              {terms.map((t) => (
                <option key={t.mahocky} value={t.mahocky}>
                  {t.tenhocky} • {t.namhoc}
                </option>
              ))}
            </select>
          </label>

          <label className="block flex-1">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Học phần phụ trách</span>
            <select
              value={selectedCourse}
              onChange={(e) => {
                setSelectedCourse(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30 cursor-pointer"
            >
              <option value="">Tất cả học phần phụ trách</option>
              {filteredCourseOptions.map((c) => (
                <option key={c.mahocphan} value={c.mahocphan}>
                  {c.mahocphan} · {c.tenhocphan}
                </option>
              ))}
            </select>
          </label>

          {(selectedTerm || selectedCourse) && (
            <button
              type="button"
              onClick={() => {
                setSelectedTerm('');
                setSelectedCourse('');
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-[#E5F4EC]/60 px-4 py-2.5 text-xs font-semibold text-[#167A59] transition hover:bg-[#E5F4EC] cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      {loadingOverview ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
          Đang tổng hợp kết quả khảo sát...
        </div>
      ) : !overview ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
          Không thể tải kết quả khảo sát.
        </div>
      ) : (
        <>
          {/* KHỐI 1: ĐÁNH GIÁ ĐỊNH LƯỢNG THEO TỪNG PHẦN CỦA PHIẾU KHẢO SÁT */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200/80 pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1.5 rounded-full bg-[#167A59]" />
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B3B2C]">
                  1. Đánh giá định lượng theo từng phần khảo sát
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {overview.tong_phieu} phiếu đã ghi nhận
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* CÁC PHẦN THANG ĐO ĐỒNG Ý (1 → 5) */}
            {(groupedSections.length > 0 || groupedWorkloads.length === 0) && (
              <div
                className={`space-y-5 ${
                  groupedWorkloads.length > 0 ? 'xl:col-span-6' : 'xl:col-span-12'
                }`}
              >
                {groupedSections.length > 0 ? (
                  groupedSections.map((sec) => (
                    <Panel
                      key={sec.phan}
                      title={sec.phan}
                      rightSlot={
                        <span className="font-mono text-xs font-extrabold text-[#167A59]">
                          TB: {sec.avg.toFixed(2)}
                          <span className="font-normal text-slate-400"> / 5.0</span>
                        </span>
                      }
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px]">
                          <span className="shrink-0 font-semibold text-rose-600 whitespace-nowrap">
                            1 · Hoàn toàn không đồng ý
                          </span>
                          <div className="flex min-w-[56px] flex-1 items-center gap-1">
                            {DONGY_LEVELS.map((lv) => (
                              <span
                                key={lv.muc}
                                title={lv.short}
                                className="h-1.5 flex-1 rounded-full cursor-help"
                                style={{ backgroundColor: lv.color }}
                              />
                            ))}
                          </div>
                          <span className="shrink-0 font-semibold text-[#167A59] whitespace-nowrap">
                            5 · Hoàn toàn đồng ý
                          </span>
                        </div>

                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white">
                          {sec.items.map((item) => {
                            const barCls = getScoreBarClass(item.diem_tb);
                            const pct = Math.min(100, Math.max(0, (item.diem_tb / 5) * 100));
                            return (
                              <div key={`${item.phan}-${item.nhomch}`} className="p-3.5 sm:px-4">
                                <div className="flex items-start justify-between gap-3">
                                  <p className="min-w-0 flex-1 text-xs font-semibold text-[#0B3B2C] leading-snug">
                                    {item.nhomch}
                                  </p>
                                  <span className="shrink-0 whitespace-nowrap font-mono text-xs font-extrabold text-[#0B3B2C]">
                                    {item.diem_tb.toFixed(2)}
                                    <span className="font-normal text-slate-400"> / 5.0</span>
                                  </span>
                                </div>

                                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${barCls}`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </Panel>
                  ))
                ) : (
                  <Panel title="Kết quả đánh giá định lượng">
                    <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                      Chưa có dữ liệu đánh giá định lượng cho bộ lọc hiện tại.
                    </div>
                  </Panel>
                )}
              </div>
            )}

            {/* CÁC PHẦN THANG ĐO THỜI LƯỢNG (NẾU PHIẾU KHẢO SÁT CÓ CÂU HỎI DẠNG THỜI LƯỢNG) */}
            {groupedWorkloads.length > 0 && (
              <div
                className={`space-y-5 ${
                  groupedSections.length > 0 ? 'xl:col-span-6' : 'xl:col-span-12'
                }`}
              >
                {groupedWorkloads.map((sec) => (
                  <Panel key={sec.phan} title={sec.phan}>
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px]">
                        {WORKLOAD_LEVELS.map((lv) => (
                          <span
                            key={lv.muc}
                            className="inline-flex items-center gap-1.5 font-medium text-slate-700 whitespace-nowrap"
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: lv.color }}
                            />
                            {lv.short}
                          </span>
                        ))}
                      </div>

                      <div className="space-y-3">
                        {sec.items.map((wl) => (
                          <div
                            key={wl.macauhoi}
                            className="rounded-xl border border-slate-200/80 bg-[#F4FAF6]/50 p-3.5"
                          >
                            <p className="text-xs font-bold text-[#0B3B2C] leading-snug">
                              <span className="mr-1.5 font-mono text-[#167A59]">
                                {wl.kyhieuch}.
                              </span>
                              {wl.noidungch}
                            </p>

                            <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                              {WORKLOAD_LEVELS.map((lv) => {
                                const found = wl.phanbo.find((p) => p.muc === lv.muc);
                                if (!found || found.tyle <= 0) return null;
                                return (
                                  <div
                                    key={lv.muc}
                                    title={`${lv.short}: ${found.tyle}% (${found.soluong} phiếu)`}
                                    style={{ width: `${found.tyle}%`, backgroundColor: lv.color }}
                                    className="h-full transition-all duration-300"
                                  />
                                );
                              })}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                {wl.phanbo
                                  .filter((p) => p.soluong > 0)
                                  .map((p) => {
                                    const meta = WORKLOAD_LEVELS.find((l) => l.muc === p.muc);
                                    return (
                                      <span key={p.muc} className="inline-flex items-center gap-1">
                                        <span
                                          className="h-2 w-2 rounded-full"
                                          style={{ backgroundColor: meta?.color || '#94a3b8' }}
                                        />
                                        <span>
                                          {meta?.short}: <strong>{p.tyle}%</strong>
                                        </span>
                                      </span>
                                    );
                                  })}
                              </div>
                              <span className="shrink-0 text-[10px] text-slate-400">
                                Tổng: {wl.tong_luot} phiếu
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Panel>
                ))}
              </div>
            )}
            </div>
          </div>

          {/* KHỐI 2: PHÂN TÍCH PHẢN HỒI VĂN BẢN CỦA SINH VIÊN (NLP + AI) */}
          <section className="space-y-5 pt-2">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#CBE9D9] pb-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 h-6 w-1.5 shrink-0 rounded-full bg-[#167A59]" />
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B3B2C]">
                    2. Phân tích phản hồi văn bản của sinh viên
                  </h2>
                  
                </div>
              </div>

            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="xl:col-span-5">
                <Panel
                  title="Phân bố cảm xúc (PhoBERT)"
                  subtitle="Tỷ lệ phản hồi tích cực, trung tính và tiêu cực."
                >
                  {overview.da_phantich_nlp > 0 ? (
                    <div className="space-y-4">
                      <div className="mx-auto h-52 max-w-[260px]">
                        <Doughnut
                          data={doughnutData}
                          options={doughnutOptions}
                          plugins={[centerTextPlugin]}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3.5 text-center">
                        {sentiments.map((s) => (
                          <div
                            key={s.tencamxuc}
                            className="rounded-xl bg-slate-50/80 px-2 py-2.5"
                          >
                            <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: SENTIMENT_COLORS[s.tencamxuc] || '#94a3b8' }}
                              />
                              <span>{s.tencamxuc}</span>
                            </div>
                            <p
                              className="mt-1 text-sm font-extrabold"
                              style={{ color: SENTIMENT_COLORS[s.tencamxuc] || '#0B3B2C' }}
                            >
                              {s.tyle}%
                            </p>
                            <p className="text-[10px] text-slate-400">{s.soluong} nhận xét</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-72 items-center justify-center text-xs text-slate-400">
                      Chưa có nhận xét nào được phân tích NLP.
                    </div>
                  )}
                </Panel>
              </div>

              <div className="xl:col-span-7">
                <Panel
                  title="Chủ đề được nhắc tới theo cảm xúc (mDeBERTa-v3)"
                  subtitle="Số lượt đề cập từng chủ đề tách theo 3 mức cảm xúc."
                >
                  <div className="h-72">
                    {topics.some((t) => t.tong_luot > 0) ? (
                      <Bar data={topicChartData} options={topicChartOptions} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Chưa có dữ liệu phân loại chủ đề.
                      </div>
                    )}
                  </div>
                </Panel>
              </div>
            </div>

            {/* GỢI Ý CẢI THIỆN (GEMINI AI) */}
            <Panel
              title="Gợi ý cải thiện cho học phần"
              
              rightSlot={
                <button
                  type="button"
                  onClick={handleGenerateAi}
                  disabled={loadingAi || overview.tong_phieu === 0}
                  className="inline-flex items-center justify-center rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#116146] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <span>{loadingAi ? 'Đang phân tích...' : 'Tạo gợi ý cải thiện'}</span>
                </button>
              }
            >
              {aiError && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle size={16} />
                  <span>{aiError}</span>
                </div>
              )}

              {!aiResult ? (
                <div className="rounded-xl border border-dashed border-[#CBE9D9] bg-[#F4FAF6] p-6 text-center text-xs text-slate-600">
                  Nhấn nút tạo gợi ý cải thiện để nhận kết quả đề xuất giải pháp cụ thể
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                        <CheckCircle2 size={15} />
                        Điểm mạnh nổi bật
                      </h3>
                      <ul className="space-y-1.5 text-xs leading-5 text-[#0B3B2C]">
                        {aiResult.diem_manh.map((item, idx) => (
                          <li key={idx}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-rose-800">
                        <TrendingDown size={15} />
                        Vấn đề cần lưu ý
                      </h3>
                      <ul className="space-y-1.5 text-xs leading-5 text-[#0B3B2C]">
                        {aiResult.van_de_can_luu_y.length > 0 ? (
                          aiResult.van_de_can_luu_y.map((item, idx) => <li key={idx}>• {item}</li>)
                        ) : (
                          <li className="text-slate-500">Chưa ghi nhận vấn đề cần lưu ý nổi bật.</li>
                        )}
                      </ul>
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                      <Lightbulb size={15} className="text-[#167A59]" />
                      Đề xuất hành động cải thiện
                    </h3>
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <ul className="space-y-2 text-xs leading-5 text-[#0B3B2C]">
                        {aiResult.de_xuat_cai_thien.map((act, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-0.5 font-bold text-[#167A59]">•</span>
                            <span>{act.noidung || act.tieude}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </Panel>
          </section>
        </>
      )}
    </div>
  );
}
