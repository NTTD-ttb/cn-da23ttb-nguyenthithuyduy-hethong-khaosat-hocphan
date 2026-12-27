import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit2,
  Eye,
  FileText,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const STATUS_META = {
  nhap: { label: 'Bản nháp', color: 'text-slate-600', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
  lenlich: { label: 'Lên lịch', color: 'text-sky-700', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  dangmo: { label: 'Đang mở', color: 'text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  dadong: { label: 'Đã đóng', color: 'text-rose-700', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const EMPTY_CAMPAIGN = {
  tendotks: '',
  mota: '',
  tgbatdau: '',
  tgketthuc: '',
  trangthai: 'nhap',
  mahocky: '',
  maboch: '',
};

function toInputDateTime(val) {
  if (!val) return '';
  const s = String(val).replace(' ', 'T');
  return s.slice(0, 16);
}

function formatDateTime(val) {
  if (!val) return '—';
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

function getTimeHint(startStr, endStr, status) {
  const now = new Date();
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

  if (status === 'dadong' || now > end) {
    const daysAgo = Math.floor((now - end) / 86400000);
    return {
      text: daysAgo <= 0 ? 'Vừa kết thúc' : `Đã kết thúc ${daysAgo} ngày trước`,
      cls: 'text-slate-500',
    };
  }
  if (now < start) {
    const daysLeft = Math.ceil((start - now) / 86400000);
    return {
      text: daysLeft <= 1 ? 'Sắp bắt đầu (< 1 ngày)' : `Bắt đầu sau ${daysLeft} ngày`,
      cls: 'text-sky-700',
    };
  }
  const daysLeft = Math.ceil((end - now) / 86400000);
  return {
    text: daysLeft <= 1 ? 'Sắp hết hạn (< 1 ngày)' : `Còn ${daysLeft} ngày`,
    cls: daysLeft <= 3 ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-semibold',
  };
}

export default function SurveyCampaignPage() {
  const [allCampaigns, setAllCampaigns] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [terms, setTerms] = useState([]);
  const [banks, setBanks] = useState([]);

  const [search, setSearch] = useState('');
  const [filterTerm, setFilterTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [modal, setModal] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [termCourses, setTermCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);

  const [coursesDrawer, setCoursesDrawer] = useState(null); // { campaign, courses, loading }

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadLookupsAndAll = async () => {
    try {
      const [cAll, tRes, bRes] = await Promise.all([
        axiosClient.get('/admin/dotkhaosat'),
        axiosClient.get('/admin/hocky'),
        axiosClient.get('/admin/bocauhoi'),
      ]);
      setAllCampaigns(Array.isArray(cAll) ? cAll : []);
      setTerms(Array.isArray(tRes) ? tRes : []);
      setBanks(Array.isArray(bRes) ? bRes : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh mục đợt khảo sát.', true);
    }
  };

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterTerm) params.mahocky = filterTerm;
      if (filterStatus) params.trangthai = filterStatus;
      if (search.trim()) params.search = search.trim();
      const res = await axiosClient.get('/admin/dotkhaosat', { params });
      setCampaigns(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh sách đợt khảo sát.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLookupsAndAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(loadCampaigns, search.trim() ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterTerm, filterStatus, search]);

  const refreshAll = async () => {
    await Promise.all([loadLookupsAndAll(), loadCampaigns()]);
  };

  const loadCoursesByTerm = async (mahocky) => {
    if (!mahocky) {
      setTermCourses([]);
      return;
    }
    setLoadingCourses(true);
    try {
      const res = await axiosClient.get(`/admin/dotkhaosat/courses-by-term/${mahocky}`);
      setTermCourses(Array.isArray(res) ? res : []);
    } catch {
      setTermCourses([]);
    } finally {
      setLoadingCourses(false);
    }
  };

  const openCoursesModal = async (campaign) => {
    setCoursesDrawer({ campaign, courses: [], loading: true });
    try {
      const res = await axiosClient.get(`/admin/dotkhaosat/courses-by-term/${campaign.mahocky}`);
      setCoursesDrawer({ campaign, courses: Array.isArray(res) ? res : [], loading: false });
    } catch {
      setCoursesDrawer({ campaign, courses: [], loading: false });
      showToast('Không thể tải danh sách học phần của đợt khảo sát.', true);
    }
  };

  const openAddModal = () => {
    setFormError('');
    const defaultTerm = filterTerm || terms[0]?.mahocky || '';
    const defaultBank = banks[0]?.maboch || '';
    setModal({
      mode: 'add',
      data: {
        ...EMPTY_CAMPAIGN,
        mahocky: defaultTerm,
        maboch: defaultBank,
      },
    });
    loadCoursesByTerm(defaultTerm);
  };

  const openEditModal = (c) => {
    setFormError('');
    setModal({
      mode: 'edit',
      data: {
        madotks: c.madotks,
        tendotks: c.tendotks,
        mota: c.mota || '',
        tgbatdau: toInputDateTime(c.tgbatdau),
        tgketthuc: toInputDateTime(c.tgketthuc),
        trangthai: c.trangthai,
        mahocky: c.mahocky,
        maboch: c.maboch,
      },
    });
    loadCoursesByTerm(c.mahocky);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const d = modal.data;
    if (d.tgbatdau && d.tgketthuc && new Date(d.tgketthuc) <= new Date(d.tgbatdau)) {
      setFormError('Thời gian kết thúc phải lớn hơn thời gian bắt đầu.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        tendotks: d.tendotks.trim(),
        mota: d.mota?.trim() || null,
        tgbatdau: d.tgbatdau.length === 16 ? `${d.tgbatdau}:00` : d.tgbatdau,
        tgketthuc: d.tgketthuc.length === 16 ? `${d.tgketthuc}:00` : d.tgketthuc,
        trangthai: d.trangthai,
        mahocky: d.mahocky,
        maboch: Number(d.maboch),
      };
      if (modal.mode === 'add') {
        await axiosClient.post('/admin/dotkhaosat', payload);
        showToast('Đã tạo đợt khảo sát mới!');
      } else {
        await axiosClient.put(`/admin/dotkhaosat/${d.madotks}`, payload);
        showToast('Đã cập nhật đợt khảo sát!');
      }
      setModal(null);
      await refreshAll();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Lỗi lưu đợt khảo sát.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (campaign, trangthai) => {
    if (campaign.trangthai === trangthai) return;
    const label = STATUS_META[trangthai]?.label || trangthai;
    if (!window.confirm(`Chuyển trạng thái đợt "${campaign.tendotks}" sang "${label}"?`)) return;
    try {
      await axiosClient.patch(`/admin/dotkhaosat/${campaign.madotks}/status`, { trangthai });
      showToast(`Đã chuyển đợt #${campaign.madotks} sang "${label}".`);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể đổi trạng thái.', true);
    }
  };

  const handleDelete = async (madotks) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa đợt khảo sát #${madotks}?`)) return;
    try {
      await axiosClient.delete(`/admin/dotkhaosat/${madotks}`);
      showToast(`Đã xóa đợt khảo sát #${madotks}.`);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa đợt khảo sát.', true);
    }
  };

  const kpi = useMemo(() => {
    const dangmo = allCampaigns.filter((c) => c.trangthai === 'dangmo').length;
    const lenlich = allCampaigns.filter((c) => c.trangthai === 'lenlich').length;
    const tongPhieu = allCampaigns.reduce((s, c) => s + (c.sophieu_danop || 0), 0);
    const tongDk = allCampaigns.reduce((s, c) => s + (c.tong_luot_dangky || 0), 0);
    return { total: allCampaigns.length, dangmo, lenlich, tongPhieu, tongDk };
  }, [allCampaigns]);

  const totalPreviewSiso = useMemo(
    () => termCourses.reduce((sum, hp) => sum + (hp.siso || 0), 0),
    [termCourses]
  );

  const hasFilters = Boolean(search.trim() || filterTerm || filterStatus);

  return (
    <div className="space-y-5 pb-8">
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

      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B3B2C] sm:text-2xl">Quản lý Đợt khảo sát</h1>
          <p className="text-xs text-slate-500">
            Đồng bộ bảng <code>dotkhaosat</code> — theo dõi tiến độ nộp phiếu, phạm vi học phần và mở/đóng đợt khảo sát.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#167A59] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#116146] transition shadow-2xs"
        >
          <Plus size={15} /> Tạo đợt khảo sát
        </button>
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng đợt khảo sát</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <ClipboardCheck size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{kpi.total}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Hiển thị {campaigns.length} theo bộ lọc</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Đang mở</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Play size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">{kpi.dangmo}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Sinh viên đang có thể nộp phiếu</p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-700">Lên lịch</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Clock size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-sky-600">{kpi.lenlich}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Chờ đến thời điểm mở đợt</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng phiếu đã nộp</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <FileText size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#167A59]">
            {kpi.tongPhieu}{' '}
            <span className="text-base font-medium text-slate-400">/ {kpi.tongDk}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Tỷ lệ chung: {kpi.tongDk > 0 ? ((kpi.tongPhieu / kpi.tongDk) * 100).toFixed(1) : '0.0'}%
          </p>
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc mô tả đợt khảo sát..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={filterTerm}
            onChange={(e) => setFilterTerm(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-medium text-[#0B3B2C] outline-none focus:border-[#167A59]"
          >
            <option value="">Tất cả học kỳ</option>
            {terms.map((t) => (
              <option key={t.mahocky} value={t.mahocky}>
                {t.tenhocky} • {t.namhoc}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-xs font-medium text-[#0B3B2C] outline-none focus:border-[#167A59]"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="nhap">Bản nháp</option>
            <option value="lenlich">Lên lịch</option>
            <option value="dangmo">Đang mở</option>
            <option value="dadong">Đã đóng</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterTerm('');
                setFilterStatus('');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw size={14} /> Đặt lại
            </button>
          )}
        </div>
      </div>

      {/* DANH SÁCH ĐỢT */}
      <div className="space-y-3.5">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-xs text-slate-400">
            Đang tải danh sách đợt khảo sát...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-xs text-slate-400">
            Chưa có đợt khảo sát phù hợp với bộ lọc.
          </div>
        ) : (
          campaigns.map((c) => {
            const st = STATUS_META[c.trangthai] || STATUS_META.nhap;
            const timeHint = getTimeHint(c.tgbatdau, c.tgketthuc, c.trangthai);
            const pct = Number(c.tyle_hoanthanh || 0);
            return (
              <div
                key={c.madotks}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-[#CBE9D9] space-y-4"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-bold text-[#167A59]">#{c.madotks}</span>
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-bold ${st.badge}`}>
                        {st.label}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="font-semibold text-slate-600">
                        {c.tenhocky} ({c.namhoc})
                      </span>
                      {timeHint && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className={timeHint.cls}>{timeHint.text}</span>
                        </>
                      )}
                    </div>

                    <h2 className="text-base font-bold text-[#0B3B2C]">{c.tendotks}</h2>
                    {c.mota && <p className="text-xs leading-5 text-slate-500">{c.mota}</p>}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-0.5 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock size={13} className="text-[#167A59]" />
                        {formatDateTime(c.tgbatdau)} → {formatDateTime(c.tgketthuc)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen size={13} className="text-[#167A59]" />
                        Bộ câu hỏi: <strong>{c.tenboch}</strong> ({c.socauhoi} câu)
                      </span>
                      <span>
                        Phạm vi: <strong>{c.sohocphan_apdung}</strong> học phần có SV đăng ký
                      </span>
                    </div>
                  </div>

                  {/* HÀNH ĐỘNG */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openCoursesModal(c)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-[#F4FAF6] px-3 py-2 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]"
                    >
                      <Eye size={14} /> Xem học phần
                    </button>

                    {c.trangthai !== 'dangmo' && c.trangthai !== 'dadong' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(c, 'dangmo')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Play size={13} /> Mở đợt
                      </button>
                    )}

                    {c.trangthai === 'dangmo' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(c, 'dadong')}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        <Lock size={13} /> Đóng đợt
                      </button>
                    )}

                    <select
                      value={c.trangthai}
                      onChange={(e) => handleStatusChange(c, e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-[#0B3B2C] outline-none focus:border-[#167A59]"
                      title="Đổi trạng thái"
                    >
                      <option value="nhap">Bản nháp</option>
                      <option value="lenlich">Lên lịch</option>
                      <option value="dangmo">Đang mở</option>
                      <option value="dadong">Đã đóng</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-[#E5F4EC] hover:text-[#167A59]"
                      title="Sửa đợt khảo sát"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.madotks)}
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                      title="Xóa đợt khảo sát"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* THANH TIẾN ĐỘ NỘP PHIẾU */}
                <div className="rounded-xl border border-slate-100 bg-[#F4FAF6] px-4 py-3">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0B3B2C]">
                      Tiến độ thu thập phiếu:{' '}
                      <span className="text-[#167A59] font-bold">{c.sophieu_danop}</span> / {c.tong_luot_dangky} lượt đăng ký
                      {c.sophieu_nhap > 0 && (
                        <span className="ml-2 text-[11px] font-medium text-amber-700">
                          (+{c.sophieu_nhap} phiếu nháp)
                        </span>
                      )}
                    </span>
                    <span className="font-extrabold text-[#167A59]">{pct.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white ring-1 ring-slate-200/70">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#167A59] to-[#0B3B2C] transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL XEM HỌC PHẦN TRONG ĐỢT */}
      {coursesDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-hidden flex flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-base font-bold text-[#0B3B2C]">
                  Học phần áp dụng — {coursesDrawer.campaign.tendotks}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {coursesDrawer.campaign.tenhocky} ({coursesDrawer.campaign.namhoc}) •{' '}
                  {coursesDrawer.courses.length} học phần có sinh viên đăng ký
                </p>
              </div>
              <button type="button" onClick={() => setCoursesDrawer(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-auto p-5 flex-1">
              {coursesDrawer.loading ? (
                <div className="py-10 text-center text-xs text-slate-400">Đang tải danh sách học phần...</div>
              ) : coursesDrawer.courses.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Chưa có học phần nào có sinh viên đăng ký trong học kỳ này.
                </div>
              ) : (
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-3.5 py-2.5">Mã học phần</th>
                      <th className="px-3.5 py-2.5">Tên học phần</th>
                      <th className="px-3.5 py-2.5">Lớp</th>
                      <th className="px-3.5 py-2.5">Khoa</th>
                      <th className="px-3.5 py-2.5">Giảng viên</th>
                      <th className="px-3.5 py-2.5 text-center">Sĩ số SV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {coursesDrawer.courses.map((hp) => (
                      <tr key={hp.mahocphan} className="hover:bg-[#F4FAF6]">
                        <td className="px-3.5 py-2.5 font-mono font-bold text-[#167A59]">{hp.mahocphan}</td>
                        <td className="px-3.5 py-2.5 font-semibold text-[#0B3B2C]">{hp.tenhocphan}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{hp.lop}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{hp.tenkhoa}</td>
                        <td className="px-3.5 py-2.5 text-slate-700">{hp.tengiangvien}</td>
                        <td className="px-3.5 py-2.5 text-center font-bold text-[#0B3B2C]">{hp.siso}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs">
              <span className="text-slate-600">
                Tổng lượt đăng ký:{' '}
                <strong>{coursesDrawer.courses.reduce((s, x) => s + (x.siso || 0), 0)}</strong>
              </span>
              <button
                type="button"
                onClick={() => setCoursesDrawer(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TẠO / SỬA */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0B3B2C]">
                  {modal.mode === 'add' ? 'Tạo đợt khảo sát mới' : `Cập nhật đợt khảo sát #${modal.data.madotks}`}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tên đợt không được trùng trong cùng một học kỳ (ràng buộc <code>uq_dotks_ten_hocky</code>).
                </p>
              </div>
              <button type="button" onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle size={15} />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tên đợt khảo sát *</label>
                <input
                  required
                  maxLength={200}
                  value={modal.data.tendotks}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, tendotks: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Học kỳ áp dụng *</label>
                <select
                  required
                  value={modal.data.mahocky}
                  onChange={(e) => {
                    const val = e.target.value;
                    setModal((m) => ({ ...m, data: { ...m.data, mahocky: val } }));
                    loadCoursesByTerm(val);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">-- Chọn học kỳ --</option>
                  {terms.map((t) => (
                    <option key={t.mahocky} value={t.mahocky}>
                      {t.tenhocky} • {t.namhoc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bộ câu hỏi khảo sát *</label>
                <select
                  required
                  value={modal.data.maboch}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, maboch: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">-- Chọn bộ câu hỏi --</option>
                  {banks.map((b) => (
                    <option key={b.maboch} value={b.maboch}>
                      {b.tenboch} ({b.socauhoi} câu)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Thời gian bắt đầu *</label>
                <input
                  required
                  type="datetime-local"
                  value={modal.data.tgbatdau}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, tgbatdau: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Thời gian kết thúc *</label>
                <input
                  required
                  type="datetime-local"
                  value={modal.data.tgketthuc}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, tgketthuc: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
                <select
                  value={modal.data.trangthai}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, trangthai: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="nhap">Bản nháp</option>
                  <option value="lenlich">Lên lịch</option>
                  <option value="dangmo">Đang mở</option>
                  <option value="dadong">Đã đóng</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mô tả</label>
                <textarea
                  rows={2}
                  value={modal.data.mota}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, mota: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* XEM TRƯỚC HỌC PHẦN ĐÃ CÓ SV ĐĂNG KÝ TRONG HỌC KỲ */}
            <div className="rounded-xl border border-[#CBE9D9]/60 bg-[#F4FAF6] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#167A59]">
                  Học phần có sinh viên đăng ký trong học kỳ này ({termCourses.length} học phần · {totalPreviewSiso} lượt đăng ký)
                </h4>
                {loadingCourses && <span className="text-[11px] text-slate-400">Đang tải...</span>}
              </div>
              {termCourses.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Chưa có học phần nào có sinh viên đăng ký trong học kỳ đã chọn.
                </p>
              ) : (
                <div className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full text-left text-[11px]">
                    <thead className="sticky top-0 bg-slate-50 font-bold text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Mã HP</th>
                        <th className="px-3 py-2">Tên học phần</th>
                        <th className="px-3 py-2">Lớp</th>
                        <th className="px-3 py-2">Giảng viên</th>
                        <th className="px-3 py-2 text-center">Sĩ số</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {termCourses.map((hp) => (
                        <tr key={hp.mahocphan}>
                          <td className="px-3 py-2 font-mono font-bold text-[#167A59]">{hp.mahocphan}</td>
                          <td className="px-3 py-2 font-semibold text-[#0B3B2C]">{hp.tenhocphan}</td>
                          <td className="px-3 py-2 text-slate-600">{hp.lop}</td>
                          <td className="px-3 py-2 text-slate-600">{hp.tengiangvien}</td>
                          <td className="px-3 py-2 text-center font-bold">{hp.siso}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : modal.mode === 'add' ? 'Tạo đợt khảo sát' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
