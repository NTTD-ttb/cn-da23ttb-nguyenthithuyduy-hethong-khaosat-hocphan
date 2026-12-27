import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  Lightbulb,
  MessageSquareText,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  TrendingDown,
  Users,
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

const WORKLOAD_COLORS = {
  1: '#0ea5e9', // Quá ít
  2: '#CBE9D9', // Hơi ít
  3: '#10b981', // Phù hợp (lý tưởng)
  4: '#f59e0b', // Hơi nhiều
  5: '#ef4444', // Quá nhiều
};

const PRIORITY_STYLES = {
  Cao: 'text-rose-700 bg-rose-50 border-rose-200',
  'Trung bình': 'text-amber-700 bg-amber-50 border-amber-200',
  Thấp: 'text-emerald-700 bg-emerald-50 border-emerald-200',
};

const PAGE_SIZE = 10;

function Panel({ title, subtitle, icon: Icon, rightSlot, children }) {
  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <Icon size={18} />
            </span>
          )}
          <div>
            <h2 className="text-sm font-bold text-[#0B3B2C]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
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
  const [feedbacks, setFeedbacks] = useState({ total: 0, items: [] });
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [page, setPage] = useState(0);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);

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

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingFeedbacks(true);
      const params = { skip: page * PAGE_SIZE, limit: PAGE_SIZE };
      if (selectedTerm) params.mahocky = selectedTerm;
      if (selectedCourse) params.mahocphan = selectedCourse;
      if (sentimentFilter) params.camxuc = sentimentFilter;
      if (topicFilter) params.chude = topicFilter;
      if (feedbackSearch.trim()) params.search = feedbackSearch.trim();

      axiosClient
        .get('/lecturer/results/feedbacks', { params })
        .then((res) => {
          if (active) setFeedbacks(res?.data || res || { total: 0, items: [] });
        })
        .catch(() => {
          if (active) setFeedbacks({ total: 0, items: [] });
        })
        .finally(() => {
          if (active) setLoadingFeedbacks(false);
        });
    }, feedbackSearch.trim() ? 300 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [selectedTerm, selectedCourse, sentimentFilter, topicFilter, feedbackSearch, page]);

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

  // --- CHARTS DATA ---
  const groupScores = overview?.nhom_tieuchi || [];
  const scoreChartData = {
    labels: groupScores.map((g) => (g.nhomch.length > 42 ? `${g.nhomch.slice(0, 42)}…` : g.nhomch)),
    datasets: [
      {
        label: 'Điểm trung bình (/5.0)',
        data: groupScores.map((g) => g.diem_tb),
        backgroundColor: '#167A59',
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  };
  const scoreChartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          title(items) {
            return groupScores[items[0].dataIndex]?.nhomch || '';
          },
          label(ctx) {
            const g = groupScores[ctx.dataIndex];
            return ` Điểm TB: ${g?.diem_tb}/5.0 (${g?.soluot_danhgia} lượt đánh giá)`;
          },
        },
      },
    },
    scales: {
      x: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: '#eef2f7' } },
      y: { grid: { display: false } },
    },
  };

  const workloads = overview?.khoiluong_hoctap || [];
  const workloadChartData = {
    labels: workloads.map((w) => w.noidungch),
    datasets: [1, 2, 3, 4, 5].map((muc) => ({
      label:
        muc === 1
          ? '1. Quá ít'
          : muc === 2
          ? '2. Hơi ít'
          : muc === 3
          ? '3. Phù hợp'
          : muc === 4
          ? '4. Hơi nhiều'
          : '5. Quá nhiều',
      data: workloads.map((w) => w.phanbo.find((p) => p.muc === muc)?.tyle || 0),
      backgroundColor: WORKLOAD_COLORS[muc],
      maxBarThickness: 26,
    })),
  };
  const workloadChartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, padding: 12, font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label(ctx) {
            const wl = workloads[ctx.dataIndex];
            const muc = ctx.datasetIndex + 1;
            const lv = wl?.phanbo.find((p) => p.muc === muc);
            return ` ${ctx.dataset.label}: ${lv?.tyle || 0}% (${lv?.soluong || 0} phiếu)`;
          },
        },
      },
    },
    scales: {
      x: { stacked: true, min: 0, max: 100, ticks: { callback: (v) => `${v}%` }, grid: { color: '#eef2f7' } },
      y: { stacked: true, grid: { display: false } },
    },
  };

  const sentiments = overview?.phanbo_camxuc || [];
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
    cutout: '66%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } },
      tooltip: {
        callbacks: {
          label(ctx) {
            const item = sentiments[ctx.dataIndex];
            return ` ${item?.tencamxuc}: ${item?.soluong || 0} (${item?.tyle || 0}%)`;
          },
        },
      },
    },
  };

  const topics = overview?.chude_camxuc || [];
  const topicChartData = {
    labels: topics.map((t) => t.tenchude),
    datasets: [
      { label: 'Tích cực', data: topics.map((t) => t.tichcuc), backgroundColor: '#10b981', borderRadius: 4 },
      { label: 'Trung tính', data: topics.map((t) => t.trungtinh), backgroundColor: '#f59e0b', borderRadius: 4 },
      { label: 'Tiêu cực', data: topics.map((t) => t.tieucuc), backgroundColor: '#ef4444', borderRadius: 4 },
    ],
  };
  const topicChartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { usePointStyle: true, padding: 12 } } },
    scales: {
      x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f7' } },
      y: { stacked: true, grid: { display: false } },
    },
  };

  const pageCount = Math.max(1, Math.ceil((feedbacks.total || 0) / PAGE_SIZE));

  return (
    <div className="space-y-6 pb-10">
      {/* BỘ LỌC KẾT QUẢ */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <Filter size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B3B2C]">Bộ lọc thống kê khảo sát</h2>
              <p className="text-[11px] text-slate-500">
                Chọn học kỳ hoặc học phần phụ trách để xem báo cáo chi tiết.
              </p>
            </div>
          </div>

          {(selectedTerm || selectedCourse) && (
            <button
              type="button"
              onClick={() => {
                setSelectedTerm('');
                setSelectedCourse('');
                setPage(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-[#E5F4EC]/60 px-3 py-1.5 text-xs font-semibold text-[#167A59] transition hover:bg-[#E5F4EC] cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Đặt lại bộ lọc</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Học kỳ</span>
            <select
              value={selectedTerm}
              onChange={(e) => {
                setSelectedTerm(e.target.value);
                setSelectedCourse('');
                setPage(0);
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

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600">Học phần phụ trách</span>
            <select
              value={selectedCourse}
              onChange={(e) => {
                setSelectedCourse(e.target.value);
                setPage(0);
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
          {/* KHỐI 1: TỔNG QUAN & ĐÁNH GIÁ ĐỊNH LƯỢNG */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Tổng số phiếu đã nộp</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
                  <FileText size={18} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{overview.tong_phieu}</p>
              <p className="mt-1 text-[11px] text-slate-500">Trên tổng sĩ số {overview.tong_siso} sinh viên</p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Tỷ lệ tham gia</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Users size={18} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-600">{overview.tyle_thamgia}%</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.min(100, overview.tyle_thamgia)}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Điểm hài lòng TB (Phần A–B)</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                  <Star size={18} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#167A59]">
                {overview.diem_tb_chung !== null ? `${overview.diem_tb_chung.toFixed(2)} / 5.0` : '—'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Thang đo mức độ đồng ý (1 → 5)</p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Phản hồi văn bản (NLP)</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
                  <BrainCircuit size={18} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">
                {overview.da_phantich_nlp}{' '}
                <span className="text-base font-medium text-slate-400">
                  / {overview.tong_nhanxet_vanban}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Nhận xét đã phân tích cảm xúc & chủ đề</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Panel
              title="Điểm trung bình theo nhóm tiêu chí (Phần A & B)"
              subtitle="Thang điểm từ 1.0 (Hoàn toàn không đồng ý) đến 5.0 (Hoàn toàn đồng ý)."
              icon={BarChart3}
            >
              <div className="h-72">
                {groupScores.length > 0 ? (
                  <Bar data={scoreChartData} options={scoreChartOptions} />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Chưa có dữ liệu đánh giá định lượng Phần A–B.
                  </div>
                )}
              </div>
            </Panel>

            <Panel
              title="Phân bố khối lượng học tập (Phần C)"
              subtitle="Biểu đồ tỷ lệ % — lưu ý mức 3 (Phù hợp) là mức lý tưởng nhất, không phải càng cao càng tốt."
              icon={Filter}
            >
              <div className="h-72">
                {workloads.length > 0 ? (
                  <Bar data={workloadChartData} options={workloadChartOptions} />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Chưa có dữ liệu đánh giá Phần C.
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* KHỐI 2: PHÂN TÍCH NLP PHẢN HỒI VĂN BẢN (PHẦN D) */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-5">
              <Panel
                title="Phân bố cảm xúc phản hồi (PhoBERT)"
                subtitle="Tỷ lệ % nhận xét văn bản từ câu 4.1 và 4.2."
                icon={MessageSquareText}
              >
                <div className="relative mx-auto h-72 max-w-sm">
                  {overview.da_phantich_nlp > 0 ? (
                    <>
                      <Doughnut data={doughnutData} options={doughnutOptions} />
                      <div className="pointer-events-none absolute inset-x-0 top-[38%] text-center">
                        <p className="text-2xl font-black text-[#0B3B2C]">{overview.da_phantich_nlp}</p>
                        <p className="text-[11px] font-medium text-slate-500">nhận xét</p>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Chưa có nhận xét nào được phân tích NLP.
                    </div>
                  )}
                </div>
              </Panel>
            </div>

            <div className="xl:col-span-7">
              <Panel
                title="Chủ đề được nhắc tới theo cảm xúc (mDeBERTa-v3)"
                subtitle="7 chủ đề trong danhmuc_chude tách theo Tích cực / Trung tính / Tiêu cực."
                icon={BrainCircuit}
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

          {/* KHỐI 3: GỢI Ý CẢI THIỆN (GEMINI AI) */}
          <Panel
            title="Gợi ý cải thiện học phần (Gemini AI)"
            subtitle="PhoBERT & mDeBERTa-v3 đảm nhận phân loại thống kê; Gemini AI tổng hợp số liệu ẩn danh để đề xuất hành động cụ thể."
            icon={Sparkles}
            rightSlot={
              <button
                type="button"
                onClick={handleGenerateAi}
                disabled={loadingAi || overview.tong_phieu === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#116146] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles size={14} className={loadingAi ? 'animate-spin' : ''} />
                <span>{loadingAi ? 'Đang phân tích bằng AI...' : 'Tạo gợi ý cải thiện bằng AI'}</span>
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
                Nhấn nút <strong>Tạo gợi ý cải thiện bằng AI</strong> để Gemini phân tích kết quả khảo sát hiện tại và đề xuất 3–5 giải pháp cụ thể (chỉ gửi số liệu tổng hợp và nhận xét đã ẩn danh).
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#E5F4EC]/60 border border-[#CBE9D9]/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-[#167A59]">Tóm tắt nhận định</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Nguồn: {aiResult.nguon === 'gemini' ? `Gemini AI (${aiResult.model_name})` : 'Rule-based dự phòng'}
                    </span>
                  </div>
                  <p className="text-xs leading-6 text-[#0B3B2C]">{aiResult.tomtat}</p>
                </div>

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
                      {aiResult.van_de_can_luu_y.map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <Lightbulb size={15} className="text-[#167A59]" />
                    Đề xuất hành động cải thiện
                  </h3>
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {aiResult.de_xuat_cai_thien.map((act, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#0B3B2C]">{act.tieude}</h4>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              PRIORITY_STYLES[act.mucdo_uutien] || PRIORITY_STYLES['Trung bình']
                            }`}
                          >
                            Ưu tiên: {act.mucdo_uutien}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-slate-600">{act.noidung}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Panel>

          {/* DANH SÁCH PHẢN HỒI VĂN BẢN ẨN DANH */}
          <Panel
            title="Phản hồi văn bản ẩn danh của sinh viên (Câu 4.1 & 4.2)"
            subtitle="Tuyệt đối không hiển thị MSSV hay thông tin cá nhân sinh viên."
            icon={FileText}
          >
            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative xl:col-span-2">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={feedbackSearch}
                  onChange={(e) => {
                    setFeedbackSearch(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Tìm trong nội dung nhận xét..."
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs text-[#0B3B2C] outline-none focus:border-[#167A59] focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
              </div>
              <select
                value={sentimentFilter}
                onChange={(e) => {
                  setSentimentFilter(e.target.value);
                  setPage(0);
                }}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#167A59]"
              >
                <option value="">Tất cả cảm xúc</option>
                <option value="Tích cực">Tích cực</option>
                <option value="Trung tính">Trung tính</option>
                <option value="Tiêu cực">Tiêu cực</option>
              </select>
              <select
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setPage(0);
                }}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#167A59]"
              >
                <option value="">Tất cả chủ đề</option>
                {topics.map((t) => (
                  <option key={t.tenchude} value={t.tenchude}>
                    {t.tenchude}
                  </option>
                ))}
              </select>
            </div>

            {loadingFeedbacks ? (
              <div className="py-8 text-center text-xs text-slate-400">Đang tải nhận xét...</div>
            ) : feedbacks.items?.length ? (
              <div className="space-y-3">
                {feedbacks.items.map((fb) => (
                  <article key={fb.macautraloi} className="rounded-xl border border-slate-200/90 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#167A59]">{fb.mahocphan}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-semibold text-[#0B3B2C]">{fb.tenhocphan}</span>
                        <span className="text-[11px] text-slate-400">(Câu {fb.kyhieuch})</span>
                      </div>
                      {fb.tencamxuc && (
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: SENTIMENT_COLORS[fb.tencamxuc] || '#64748b' }}
                        >
                          ● {fb.tencamxuc}
                          {fb.dotincay_camxuc !== null && fb.dotincay_camxuc !== undefined
                            ? ` (${Math.round(fb.dotincay_camxuc * 100)}%)`
                            : ''}
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm leading-6 text-[#0B3B2C]">{fb.noidungvanban}</p>
                    {fb.chudes?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                        {fb.chudes.map((c) => (
                          <span key={c.tenchude} className="font-semibold text-[#167A59]">
                            #{c.tenchude} ({Math.round(c.dotincay * 100)}%)
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-[#F4FAF6] py-10 text-center text-xs text-slate-500">
                Chưa có nhận xét văn bản phù hợp với bộ lọc.
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span>
                {feedbacks.total} nhận xét · Trang {Math.min(page + 1, pageCount)} / {pageCount}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  <ChevronLeft size={14} /> Trước
                </button>
                <button
                  type="button"
                  disabled={page + 1 >= pageCount}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Sau <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
