import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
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

const PAGE_SIZE = 10;
const COMPARE_PAGE_SIZE = 5;

function getOverallGrade(score) {
  if (score === null || score === undefined) return { label: 'Chưa đủ dữ liệu', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
  if (score >= 4.5) return { label: 'Xuất sắc', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (score >= 4.0) return { label: 'Khá tốt', cls: 'bg-[#E5F4EC] text-[#167A59] border-[#CBE9D9]' };
  if (score >= 3.5) return { label: 'Khá', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
  if (score >= 3.0) return { label: 'Cần theo dõi', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { label: 'Cần cải thiện', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
}

function getAspectLabel(score) {
  if (score >= 4.0) return { label: 'Điểm mạnh', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  if (score >= 3.5) return { label: 'Khá tốt', cls: 'text-[#167A59] bg-[#E5F4EC]/70 border-[#CBE9D9]/60' };
  if (score >= 3.0) return { label: 'Cần theo dõi', cls: 'text-amber-700 bg-amber-50 border-amber-200' };
  return { label: 'Cần cải thiện', cls: 'text-rose-700 bg-rose-50 border-rose-200' };
}

function formatDateTime(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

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

export default function NlpAnalysisPage() {
  const [filterOptions, setFilterOptions] = useState({
    khoas: [],
    hockys: [],
    dotkhaosats: [],
    giangviens: [],
    hocphans: [],
  });

  const [mahocky, setMahocky] = useState('');
  const [madotks, setMadotks] = useState('');
  const [makhoa, setMakhoa] = useState('');
  const [magiangvien, setMagiangvien] = useState('');
  const [mahocphan, setMahocphan] = useState('');

  const [compareTab, setCompareTab] = useState('giangvien'); // 'giangvien' | 'hocphan'
  const [comparePage, setComparePage] = useState(0);

  const [overview, setOverview] = useState(null);
  const [feedbacks, setFeedbacks] = useState({ total: 0, items: [] });
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [page, setPage] = useState(0);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);
  const [runningNlp, setRunningNlp] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [aiResult, setAiResult] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    axiosClient
      .get('/admin/results/filters')
      .then((res) => {
        if (res && typeof res === 'object') {
          setFilterOptions({
            khoas: res.khoas || [],
            hockys: res.hockys || [],
            dotkhaosats: res.dotkhaosats || [],
            giangviens: res.giangviens || [],
            hocphans: res.hocphans || [],
          });
        }
      })
      .catch(() => {
        showToast('Không thể tải danh mục bộ lọc.', true);
      });
  }, []);

  const filteredCampaigns = useMemo(() => {
    if (!mahocky) return filterOptions.dotkhaosats;
    return filterOptions.dotkhaosats.filter((d) => d.mahocky === mahocky);
  }, [filterOptions.dotkhaosats, mahocky]);

  const filteredLecturers = useMemo(() => {
    if (!makhoa) return filterOptions.giangviens;
    return filterOptions.giangviens.filter((g) => !g.makhoa || g.makhoa === makhoa);
  }, [filterOptions.giangviens, makhoa]);

  const filteredCourses = useMemo(() => {
    return filterOptions.hocphans.filter((hp) => {
      if (makhoa && hp.makhoa !== makhoa) return false;
      if (mahocky && hp.mahocky !== mahocky) return false;
      if (magiangvien && hp.magiangvien !== magiangvien) return false;
      return true;
    });
  }, [filterOptions.hocphans, makhoa, mahocky, magiangvien]);

  useEffect(() => {
    let active = true;
    setLoadingOverview(true);
    setAiResult(null);
    setAiError('');

    const params = {};
    if (madotks) params.madotks = madotks;
    if (makhoa) params.makhoa = makhoa;
    if (mahocky) params.mahocky = mahocky;
    if (magiangvien) params.magiangvien = magiangvien;
    if (mahocphan) params.mahocphan = mahocphan;

    axiosClient
      .get('/admin/results/overview', { params })
      .then((res) => {
        if (active) setOverview(res?.data || res);
      })
      .catch((err) => {
        console.error(err);
        if (active) setOverview(null);
      })
      .finally(() => {
        if (active) setLoadingOverview(false);
      });

    return () => {
      active = false;
    };
  }, [madotks, makhoa, mahocky, magiangvien, mahocphan, refreshTick]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingFeedbacks(true);
      const params = { skip: page * PAGE_SIZE, limit: PAGE_SIZE };
      if (madotks) params.madotks = madotks;
      if (makhoa) params.makhoa = makhoa;
      if (mahocky) params.mahocky = mahocky;
      if (magiangvien) params.magiangvien = magiangvien;
      if (mahocphan) params.mahocphan = mahocphan;
      if (sentimentFilter) params.camxuc = sentimentFilter;
      if (topicFilter) params.chude = topicFilter;
      if (feedbackSearch.trim()) params.search = feedbackSearch.trim();

      axiosClient
        .get('/admin/results/feedbacks', { params })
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
  }, [madotks, makhoa, mahocky, magiangvien, mahocphan, sentimentFilter, topicFilter, feedbackSearch, page, refreshTick]);

  const handleRunNlp = async () => {
    setRunningNlp(true);
    try {
      const params = madotks ? { madotks } : {};
      const res = await axiosClient.post('/admin/results/run-nlp', null, { params });
      const doneCount = res?.analyzed ?? res?.processed ?? res?.phanhoi_processed ?? 0;
      showToast(
        res?.message || `Đã chạy phân tích NLP (PhoBERT + mDeBERTa-v3). Số phiếu xử lý: ${doneCount}.`
      );
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi chạy NLP pipeline.', true);
    } finally {
      setRunningNlp(false);
    }
  };

  const handleGenerateAi = async () => {
    setLoadingAi(true);
    setAiError('');
    try {
      const res = await axiosClient.post('/admin/results/ai-recommendations', {
        madotks: madotks ? Number(madotks) : null,
        makhoa: makhoa || null,
        mahocky: mahocky || null,
        magiangvien: magiangvien || null,
        mahocphan: mahocphan || null,
      });
      setAiResult(res?.data || res);
    } catch (err) {
      setAiError(err.response?.data?.detail || 'Không thể tạo gợi ý cải thiện lúc này.');
    } finally {
      setLoadingAi(false);
    }
  };

  const resetFilters = () => {
    setMahocky('');
    setMadotks('');
    setMakhoa('');
    setMagiangvien('');
    setMahocphan('');
    setComparePage(0);
    setPage(0);
  };

  // --- HELPERS NHÓM TIÊU CHÍ (PHẦN ĐỊNH LƯỢNG) & CHARTS ---
  const groupScores = useMemo(() => overview?.nhom_tieuchi || [], [overview]);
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

  const groupedWorkloads = useMemo(() => {
    const workloads = overview?.khoiluong_hoctap || [];
    const map = new Map();
    for (const item of workloads) {
      const sectionName = item.phan || 'Đánh giá thời lượng học tập';
      if (!map.has(sectionName)) {
        map.set(sectionName, []);
      }
      map.get(sectionName).push(item);
    }
    return Array.from(map.entries()).map(([phan, items]) => ({ phan, items }));
  }, [overview]);

  const sentiments = overview?.phanbo_camxuc || [];
  const totalNlpCount = overview?.da_phantich_nlp || 0;

  const centerTextPlugin = useMemo(
    () => ({
      id: 'adminCenterNlpCounter',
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

  const compareList =
    compareTab === 'giangvien' ? overview?.bang_giangvien || [] : overview?.bang_hocphan || [];
  const comparePageCount = Math.max(1, Math.ceil(compareList.length / COMPARE_PAGE_SIZE));
  const safeComparePage = Math.min(comparePage, comparePageCount - 1);
  const pagedCompareList = compareList.slice(
    safeComparePage * COMPARE_PAGE_SIZE,
    (safeComparePage + 1) * COMPARE_PAGE_SIZE
  );

  const pageCount = Math.max(1, Math.ceil((feedbacks.total || 0) / PAGE_SIZE));
  const pendingNlp = overview?.so_phieu_chua_nlp || 0;
  const errorNlp = overview?.so_phieu_loi_nlp || 0;
  const hasFilters = Boolean(mahocky || madotks || makhoa || magiangvien || mahocphan);

  const posPct = sentiments.find((s) => s.tencamxuc === 'Tích cực')?.tyle || 0;
  const neuPct = sentiments.find((s) => s.tencamxuc === 'Trung tính')?.tyle || 0;
  const negPct = sentiments.find((s) => s.tencamxuc === 'Tiêu cực')?.tyle || 0;

  return (
    <div className="space-y-6 pb-10">
      {toast && (
        <div
          className={`fixed right-6 top-20 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.isError ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER + BỘ LỌC 5 CHIỀU */}
      <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#0B3B2C] sm:text-2xl">
              Kết quả khảo sát 
            </h1>
            
          </div>
          <div className="flex flex-wrap gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw size={14} /> Đặt lại lọc
              </button>
            )}
            <button
              type="button"
              onClick={handleRunNlp}
              disabled={runningNlp}
              className="inline-flex items-center gap-2 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
            >
              <Play size={14} className={runningNlp ? 'animate-pulse' : ''} />
              <span>{runningNlp ? 'Đang chạy NLP...' : 'Chạy phân tích NLP'}</span>
              {pendingNlp > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B3B2C]">
                  {pendingNlp}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Học kỳ</span>
            <select
              value={mahocky}
              onChange={(e) => {
                setMahocky(e.target.value);
                setMadotks('');
                setMahocphan('');
                setComparePage(0);
                setPage(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none focus:border-[#167A59] focus:bg-white"
            >
              <option value="">Tất cả học kỳ</option>
              {filterOptions.hockys.map((h) => (
                <option key={h.mahocky} value={h.mahocky}>
                  {h.tenhocky} • {h.namhoc}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Đợt khảo sát</span>
            <select
              value={madotks}
              onChange={(e) => {
                setMadotks(e.target.value);
                setComparePage(0);
                setPage(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none focus:border-[#167A59] focus:bg-white"
            >
              <option value="">Tất cả đợt khảo sát</option>
              {filteredCampaigns.map((d) => (
                <option key={d.madotks} value={d.madotks}>
                  #{d.madotks} · {d.tendotks}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Khoa</span>
            <select
              value={makhoa}
              onChange={(e) => {
                setMakhoa(e.target.value);
                setMagiangvien('');
                setMahocphan('');
                setComparePage(0);
                setPage(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none focus:border-[#167A59] focus:bg-white"
            >
              <option value="">Tất cả khoa</option>
              {filterOptions.khoas.map((k) => (
                <option key={k.makhoa} value={k.makhoa}>
                  {k.tenkhoa}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Giảng viên</span>
            <select
              value={magiangvien}
              onChange={(e) => {
                setMagiangvien(e.target.value);
                setMahocphan('');
                setComparePage(0);
                setPage(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none focus:border-[#167A59] focus:bg-white"
            >
              <option value="">Tất cả giảng viên</option>
              {filteredLecturers.map((gv) => (
                <option key={gv.manguoidung} value={gv.manguoidung}>
                  {gv.tennguoidung} ({gv.manguoidung})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Học phần</span>
            <select
              value={mahocphan}
              onChange={(e) => {
                setMahocphan(e.target.value);
                setComparePage(0);
                setPage(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-semibold text-[#0B3B2C] outline-none focus:border-[#167A59] focus:bg-white"
            >
              <option value="">Tất cả học phần</option>
              {filteredCourses.map((hp) => (
                <option key={hp.mahocphan} value={hp.mahocphan}>
                  {hp.mahocphan} · {hp.tenhocphan}
                </option>
              ))}
            </select>
          </label>
        </div>

        {errorNlp > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
            <AlertTriangle size={15} />
            <span>
              Phát hiện <strong>{errorNlp}</strong> phiếu phản hồi gặp lỗi khi phân tích NLP (<code>trangthaiphantich = &apos;loi&apos;</code>).
              Nhấn <strong>Chạy phân tích NLP</strong> để thử xử lý lại.
            </span>
          </div>
        )}
      </div>

      {loadingOverview ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
          Đang tổng hợp dữ liệu phân tích...
        </div>
      ) : !overview ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
          Không thể tải kết quả khảo sát.
        </div>
      ) : (
        <>
          {/* CẤP ĐỘ 2: PHIẾU ĐÁNH GIÁ CHI TIẾT HỌC PHẦN (HIỆN KHI CHỌN HỌC PHẦN) */}
          {overview.chitiet_hocphan && (
            <section className="overflow-hidden rounded-2xl border border-[#CBE9D9] bg-white shadow-sm">
              <div className="bg-gradient-to-r from-[#167A59] to-[#0B3B2C] p-5 text-white">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E5F4EC]">
                      <Award size={13} /> Phiếu đánh giá chi tiết học phần
                    </span>
                    <h2 className="text-xl font-extrabold">{overview.chitiet_hocphan.tenhocphan}</h2>
                    <p className="text-xs text-white/90">
                      Mã HP: <strong className="font-mono">{overview.chitiet_hocphan.mahocphan}</strong> · Lớp:{' '}
                      <strong>{overview.chitiet_hocphan.lop}</strong> · Giảng viên:{' '}
                      <strong>{overview.chitiet_hocphan.tengiangvien}</strong>
                    </p>
                    <p className="text-[11px] text-white/80">
                      {overview.chitiet_hocphan.tenkhoa} • {overview.chitiet_hocphan.tenhocky} ({overview.chitiet_hocphan.namhoc})
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {(() => {
                      const g = getOverallGrade(overview.diem_tb_chung);
                      return (
                        <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${g.cls}`}>
                          {g.label}
                        </span>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => {
                        setMahocphan('');
                        setPage(0);
                      }}
                      className="text-[11px] font-semibold text-white/90 underline hover:text-white"
                    >
                      Quay lại tổng quan
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* THANH CẢM XÚC 3 MÀU */}
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0B3B2C]">Phân bố cảm xúc (PhoBERT)</span>
                    <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                      <span className="text-emerald-700">● Tích cực: {posPct}%</span>
                      <span className="text-amber-700">● Trung tính: {neuPct}%</span>
                      <span className="text-rose-700">● Tiêu cực: {negPct}%</span>
                    </div>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    {overview.da_phantich_nlp > 0 ? (
                      <>
                        <div className="bg-emerald-500" style={{ width: `${posPct}%` }} />
                        <div className="bg-amber-400" style={{ width: `${neuPct}%` }} />
                        <div className="bg-rose-500" style={{ width: `${negPct}%` }} />
                      </>
                    ) : (
                      <div className="w-full bg-slate-200" />
                    )}
                  </div>
                </div>

                {/* LƯỚI ĐIỂM TỪNG KHÍA CẠNH */}
                {groupScores.length > 0 && (
                  <div>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                      Đánh giá theo từng nhóm tiêu chí (Phần A & B)
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {groupScores.map((g, i) => {
                        const meta = getAspectLabel(g.diem_tb);
                        return (
                          <div key={i} className="rounded-xl border border-slate-200 bg-[#F4FAF6]/60 p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#0B3B2C] line-clamp-2">{g.nhomch}</p>
                              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.cls}`}>
                                {meta.label}
                              </span>
                            </div>
                            <div className="mt-2 flex items-baseline justify-between">
                              <span className="text-lg font-extrabold text-[#167A59]">
                                {g.diem_tb.toFixed(2)}
                                <span className="text-xs font-medium text-slate-400"> / 5.0</span>
                              </span>
                              <span className="text-[11px] text-slate-500">{g.soluot_danhgia} lượt</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* KHỐI 1: ĐÁNH GIÁ ĐỊNH LƯỢNG THEO TỪNG PHẦN KHẢO SÁT */}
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
                        Chưa có dữ liệu định lượng cho bộ lọc hiện tại.
                      </div>
                    </Panel>
                  )}
                </div>
              )}

              {/* CÁC PHẦN THANG ĐO THỜI LƯỢNG */}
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

          {/* KHỐI 2: PHÂN TÍCH PHẢN HỒI VĂN BẢN CỦA SINH VIÊN (NLP) */}
          <section className="space-y-5 pt-2">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#CBE9D9] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1.5 shrink-0 rounded-full bg-[#167A59]" />
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B3B2C]">
                  2. Phân tích phản hồi văn bản của sinh viên
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {overview.da_phantich_nlp} / {overview.tong_nhanxet_vanban} nhận xét đã phân tích NLP
              </span>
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
          </section>

          {/* BẢNG SO SÁNH 2 TAB: THEO GIẢNG VIÊN / THEO HỌC PHẦN */}
          <Panel
            title="Bảng so sánh chi tiết"
            
            rightSlot={
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setCompareTab('giangvien');
                    setComparePage(0);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition ${
                    compareTab === 'giangvien'
                      ? 'bg-[#167A59] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0B3B2C]'
                  }`}
                >
                  <Users size={13} /> Theo Giảng viên ({overview.bang_giangvien?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareTab('hocphan');
                    setComparePage(0);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition ${
                    compareTab === 'hocphan'
                      ? 'bg-[#167A59] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0B3B2C]'
                  }`}
                >
                  <BookOpen size={13} /> Theo Học phần ({overview.bang_hocphan?.length || 0})
                </button>
              </div>
            }
          >
            <div className="overflow-x-auto">
              {compareTab === 'giangvien' ? (
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-[#116146] bg-[#167A59] text-[11px] font-bold uppercase tracking-wider text-white">
                    <tr>
                      <th className="px-4 py-3">Giảng viên</th>
                      <th className="px-4 py-3">Khoa</th>
                      <th className="px-4 py-3 text-center">Số HP</th>
                      <th className="px-4 py-3 text-center">Phiếu / Sĩ số</th>
                      <th className="px-4 py-3 text-center">Điểm TB (A–B)</th>
                      <th className="px-4 py-3 text-center">Tỷ lệ tiêu cực (NLP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedCompareList.length > 0 ? (
                      pagedCompareList.map((gv) => {
                        const active = magiangvien === gv.magiangvien;
                        return (
                          <tr
                            key={gv.magiangvien}
                            onClick={() => {
                              setMagiangvien(active ? '' : gv.magiangvien);
                              setMahocphan('');
                              setComparePage(0);
                              setPage(0);
                            }}
                            className={`cursor-pointer transition ${
                              active ? 'bg-[#E5F4EC]/60 font-semibold' : 'hover:bg-[#F4FAF6]'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <span className="font-bold text-[#0B3B2C]">{gv.tengiangvien}</span>
                              <span className="ml-2 font-mono text-[10px] text-slate-400">{gv.magiangvien}</span>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{gv.tenkhoa}</td>
                            <td className="px-4 py-3 text-center">{gv.sohocphan}</td>
                            <td className="px-4 py-3 text-center">
                              <strong>{gv.sophieu_danop}</strong> / {gv.tong_siso}
                            </td>
                            <td className="px-4 py-3 text-center font-bold text-[#167A59]">
                              {gv.diem_tb !== null ? `${gv.diem_tb.toFixed(2)}/5` : '—'}
                            </td>
                            <td className="px-4 py-3 text-center font-bold">
                              <span className={gv.tyle_tieucuc >= 30 ? 'text-rose-600' : 'text-emerald-700'}>
                                {gv.tyle_tieucuc}%
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          Chưa có dữ liệu giảng viên trong phạm vi lọc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-[#116146] bg-[#167A59] text-[11px] font-bold uppercase tracking-wider text-white">
                    <tr>
                      <th className="px-4 py-3">Học phần</th>
                      <th className="px-4 py-3">Lớp</th>
                      <th className="px-4 py-3">Giảng viên</th>
                      <th className="px-4 py-3">Học kỳ</th>
                      <th className="px-4 py-3 text-center">Phiếu / Sĩ số</th>
                      <th className="px-4 py-3 text-center">Điểm TB (A–B)</th>
                      <th className="px-4 py-3 text-center">Tiêu cực (NLP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedCompareList.length > 0 ? (
                      pagedCompareList.map((hp) => {
                        const active = mahocphan === hp.mahocphan;
                        return (
                          <tr
                            key={hp.mahocphan}
                            onClick={() => {
                              setMahocphan(active ? '' : hp.mahocphan);
                              setComparePage(0);
                              setPage(0);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className={`cursor-pointer transition ${
                              active ? 'bg-[#E5F4EC]/60 font-semibold' : 'hover:bg-[#F4FAF6]'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0B3B2C]">{hp.tenhocphan}</p>
                              <p className="font-mono text-[10px] text-[#167A59]">{hp.mahocphan}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-600 font-semibold">{hp.lop}</td>
                            <td className="px-4 py-3 text-slate-700">{hp.tengiangvien}</td>
                            <td className="px-4 py-3 text-slate-600">
                              {hp.tenhocky} ({hp.namhoc})
                            </td>
                            <td className="px-4 py-3 text-center">
                              <strong>{hp.sophieu_danop}</strong> / {hp.siso}
                            </td>
                            <td className="px-4 py-3 text-center font-bold text-[#167A59]">
                              {hp.diem_tb !== null ? `${hp.diem_tb.toFixed(2)}/5` : '—'}
                            </td>
                            <td className="px-4 py-3 text-center font-bold">
                              <span className={hp.tyle_tieucuc >= 30 ? 'text-rose-600' : 'text-emerald-700'}>
                                {hp.tyle_tieucuc}%
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                          Chưa có dữ liệu học phần trong phạm vi lọc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>

            {compareList.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>
                  {compareList.length} {compareTab === 'giangvien' ? 'giảng viên' : 'học phần'} · Trang{' '}
                  {safeComparePage + 1} / {comparePageCount}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeComparePage === 0}
                    onClick={() => setComparePage((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} /> Trước
                  </button>
                  <button
                    type="button"
                    disabled={safeComparePage + 1 >= comparePageCount}
                    onClick={() => setComparePage((p) => Math.min(comparePageCount - 1, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Sau <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </Panel>

          {/* KHỐI 3: GỢI Ý CẢI THIỆN (GEMINI AI) */}
          <Panel
            title="Gợi ý cải thiện"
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

          {/* KHỐI 4: DANH SÁCH PHẢN HỒI ẨN DANH */}
          <Panel title="Nội dung các phản hồi văn bản">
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
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#167A59]"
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
                  <article key={fb.macautraloi} className="rounded-xl border border-slate-200/90 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#0B3B2C]">{fb.tenhocphan}</span>
                        {fb.thoigiangui && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock size={11} /> {formatDateTime(fb.thoigiangui)}
                          </span>
                        )}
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

                    <p className="text-sm leading-6 text-[#0B3B2C]">{fb.noidungvanban}</p>

                    {fb.chudes?.length > 0 && (
                      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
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
                Chưa có nhận xét văn bản phù hợp.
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
