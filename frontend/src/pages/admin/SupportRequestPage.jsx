import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  EyeOff,
  LifeBuoy,
  MessageSquareReply,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const TARGET_META = {
  tatca: 'Tất cả người dùng',
  sinhvien: 'Sinh viên',
  giangvien: 'Giảng viên',
  canhan: 'Cá nhân',
};

const SUPPORT_STATUS = {
  cho_xu_ly: { label: 'Chờ xử lý', color: 'text-amber-700' },
  dang_xu_ly: { label: 'Đang xử lý', color: 'text-sky-700' },
  da_xu_ly: { label: 'Đã xử lý', color: 'text-emerald-700' },
};

const QUICK_REPLIES = [
  {
    label: 'Bổ sung học phần',
    status: 'da_xu_ly',
    text: 'Nhà trường đã kiểm tra và bổ sung học phần còn thiếu vào danh sách khảo sát của bạn. Bạn vui lòng tải lại trang Khảo sát học phần để thực hiện đánh giá.',
  },
  {
    label: 'Đang kiểm tra lớp',
    status: 'dang_xu_ly',
    text: 'Quản trị viên đã tiếp nhận yêu cầu và đang phối hợp với Phòng Đào tạo để rà soát thông tin lớp/học phần. Kết quả sẽ được cập nhật sớm nhất.',
  },
  {
    label: 'Xác nhận đã xử lý',
    status: 'da_xu_ly',
    text: 'Yêu cầu của bạn đã được xử lý hoàn tất. Nếu vẫn còn vướng mắc, bạn vui lòng gửi phản hồi mới hoặc liên hệ bộ phận hỗ trợ.',
  },
];

const EMPTY_TB = {
  tieudetb: '',
  noidungtb: '',
  doituongnhan: 'tatca',
  trangthai: 'hienthi',
  manguoinhan: '',
};

const PAGE_SIZE = 6;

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

function PaginationBar({ total, unitLabel, page, pageCount, onPageChange }) {
  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-500 shadow-2xs">
      <span>
        {total} {unitLabel} · Trang {page + 1} / {pageCount}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-slate-50"
        >
          <ChevronLeft size={14} /> Trước
        </button>
        <button
          type="button"
          disabled={page + 1 >= pageCount}
          onClick={() => onPageChange(Math.min(pageCount - 1, page + 1))}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:bg-slate-50"
        >
          Sau <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export default function SupportRequestPage() {
  const [tab, setTab] = useState('thongbao'); // 'thongbao' | 'hotro'

  const [allThongBao, setAllThongBao] = useState([]);
  const [thongbaos, setThongbaos] = useState([]);
  const [allYeuCau, setAllYeuCau] = useState([]);
  const [yeucaus, setYeucaus] = useState([]);
  const [users, setUsers] = useState([]);

  // Filters Thông báo
  const [tbTargetFilter, setTbTargetFilter] = useState('');
  const [tbStatusFilter, setTbStatusFilter] = useState('');
  const [tbSearch, setTbSearch] = useState('');
  const [tbPage, setTbPage] = useState(0);

  // Filters Hỗ trợ
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [ycPage, setYcPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const [tbModal, setTbModal] = useState(null);
  const [replyModal, setReplyModal] = useState(null);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadStatsAndUsers = async () => {
    try {
      const [tbAll, ycAll, uRes] = await Promise.all([
        axiosClient.get('/admin/thongbao'),
        axiosClient.get('/admin/yeucauhotro'),
        axiosClient.get('/admin/users'),
      ]);
      setAllThongBao(Array.isArray(tbAll) ? tbAll : []);
      setAllYeuCau(Array.isArray(ycAll) ? ycAll : []);
      setUsers(Array.isArray(uRes) ? uRes : []);
    } catch {
      // ignore
    }
  };

  const loadThongBao = async () => {
    try {
      const params = {};
      if (tbTargetFilter) params.doituongnhan = tbTargetFilter;
      if (tbStatusFilter) params.trangthai = tbStatusFilter;
      if (tbSearch.trim()) params.search = tbSearch.trim();
      const res = await axiosClient.get('/admin/thongbao', { params });
      setThongbaos(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh sách thông báo.', true);
    }
  };

  const loadYeuCau = async () => {
    try {
      const params = {};
      if (statusFilter) params.trangthaixuly = statusFilter;
      if (typeFilter) params.loaiyc = typeFilter;
      if (search.trim()) params.search = search.trim();
      const res = await axiosClient.get('/admin/yeucauhotro', { params });
      setYeucaus(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải yêu cầu hỗ trợ.', true);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([loadStatsAndUsers(), loadThongBao(), loadYeuCau()]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(loadThongBao, tbSearch.trim() ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tbTargetFilter, tbStatusFilter, tbSearch]);

  useEffect(() => {
    const t = setTimeout(loadYeuCau, search.trim() ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, typeFilter, search]);

  const kpi = useMemo(() => {
    const tbShow = allThongBao.filter((t) => t.trangthai === 'hienthi').length;
    const tbHide = allThongBao.length - tbShow;
    const ycWait = allYeuCau.filter((y) => y.trangthaixuly === 'cho_xu_ly').length;
    const ycProg = allYeuCau.filter((y) => y.trangthaixuly === 'dang_xu_ly').length;
    const ycDone = allYeuCau.filter((y) => y.trangthaixuly === 'da_xu_ly').length;
    return { tbTotal: allThongBao.length, tbShow, tbHide, ycTotal: allYeuCau.length, ycWait, ycProg, ycDone };
  }, [allThongBao, allYeuCau]);

  const requestTypes = useMemo(() => {
    const set = new Set();
    for (const y of allYeuCau) {
      if (y.loaiyc) set.add(y.loaiyc);
    }
    return Array.from(set).sort();
  }, [allYeuCau]);

  const refreshThongBao = async () => {
    await Promise.all([loadThongBao(), loadStatsAndUsers()]);
  };

  const refreshYeuCau = async () => {
    await Promise.all([loadYeuCau(), loadStatsAndUsers()]);
  };

  const handleSaveTb = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const d = tbModal.data;
      const payload = {
        tieudetb: d.tieudetb.trim(),
        noidungtb: d.noidungtb.trim(),
        doituongnhan: d.doituongnhan,
        trangthai: d.trangthai,
        manguoinhan: d.doituongnhan === 'canhan' ? d.manguoinhan || null : null,
      };
      if (tbModal.mode === 'add') {
        await axiosClient.post('/admin/thongbao', payload);
        showToast('Đã phát thông báo mới!');
      } else {
        await axiosClient.put(`/admin/thongbao/${d.matb}`, payload);
        showToast('Đã cập nhật thông báo!');
      }
      setTbModal(null);
      await refreshThongBao();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu thông báo.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTbStatus = async (tb) => {
    const nextStatus = tb.trangthai === 'hienthi' ? 'an' : 'hienthi';
    try {
      await axiosClient.patch(`/admin/thongbao/${tb.matb}/status`, { trangthai: nextStatus });
      showToast(nextStatus === 'hienthi' ? `Đã hiển thị thông báo #${tb.matb}.` : `Đã ẩn thông báo #${tb.matb}.`);
      await refreshThongBao();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể đổi trạng thái thông báo.', true);
    }
  };

  const handleDeleteTb = async (matb) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa thông báo #${matb}?`)) return;
    try {
      await axiosClient.delete(`/admin/thongbao/${matb}`);
      showToast(`Đã xóa thông báo #${matb}.`);
      await refreshThongBao();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa thông báo.', true);
    }
  };

  const handleSaveReply = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axiosClient.put(`/admin/yeucauhotro/${replyModal.mayc}`, {
        trangthaixuly: replyModal.trangthaixuly,
        noidungphanhoi: replyModal.noidungphanhoi?.trim() || null,
      });
      showToast(`Đã cập nhật phản hồi cho yêu cầu #${replyModal.mayc}!`);
      setReplyModal(null);
      await refreshYeuCau();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể cập nhật phản hồi.', true);
    } finally {
      setSaving(false);
    }
  };

  const hasTbFilters = Boolean(tbTargetFilter || tbStatusFilter || tbSearch.trim());
  const hasYcFilters = Boolean(statusFilter || typeFilter || search.trim());

  const tbPageCount = Math.max(1, Math.ceil(thongbaos.length / PAGE_SIZE));
  const safeTbPage = Math.min(tbPage, tbPageCount - 1);
  const pagedThongbaos = thongbaos.slice(safeTbPage * PAGE_SIZE, (safeTbPage + 1) * PAGE_SIZE);

  const ycPageCount = Math.max(1, Math.ceil(yeucaus.length / PAGE_SIZE));
  const safeYcPage = Math.min(ycPage, ycPageCount - 1);
  const pagedYeucaus = yeucaus.slice(safeYcPage * PAGE_SIZE, (safeYcPage + 1) * PAGE_SIZE);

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

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500">Tổng thông báo</span>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{kpi.tbTotal}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            <span className="text-emerald-700 font-semibold">{kpi.tbShow} hiển thị</span> · {kpi.tbHide} đang ẩn
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold text-amber-700">Chờ xử lý</span>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">{kpi.ycWait}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Yêu cầu sinh viên mới gửi</p>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold text-sky-700">Đang xử lý</span>
          <p className="mt-2 text-2xl font-extrabold text-sky-600">{kpi.ycProg}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Đang phối hợp kiểm tra</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold text-emerald-700">Đã xử lý</span>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">{kpi.ycDone}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Trên tổng {kpi.ycTotal} yêu cầu</p>
        </div>
      </div>

      {/* TABS + BỘ LỌC */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex w-fit items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('thongbao')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition ${
                tab === 'thongbao' ? 'bg-[#167A59] text-white shadow-xs' : 'text-slate-600 hover:text-[#0B3B2C]'
              }`}
            >
              <Bell size={14} /> Thông báo ({kpi.tbTotal})
            </button>
            <button
              type="button"
              onClick={() => setTab('hotro')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition ${
                tab === 'hotro' ? 'bg-[#167A59] text-white shadow-xs' : 'text-slate-600 hover:text-[#0B3B2C]'
              }`}
            >
              <LifeBuoy size={14} /> Hỗ trợ sinh viên ({kpi.ycTotal})
              {kpi.ycWait > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B3B2C]">
                  {kpi.ycWait}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tab === 'thongbao' ? (
              hasTbFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setTbTargetFilter('');
                    setTbStatusFilter('');
                    setTbSearch('');
                    setTbPage(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw size={13} /> Đặt lại lọc
                </button>
              )
            ) : (
              hasYcFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('');
                    setTypeFilter('');
                    setSearch('');
                    setYcPage(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw size={13} /> Đặt lại lọc
                </button>
              )
            )}

            {tab === 'thongbao' && (
              <button
                type="button"
                onClick={() => setTbModal({ mode: 'add', data: { ...EMPTY_TB } })}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] transition shadow-2xs cursor-pointer"
              >
                <Plus size={15} /> Tạo thông báo mới
              </button>
            )}
          </div>
        </div>

        {tab === 'thongbao' ? (
          <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative lg:col-span-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={tbSearch}
                onChange={(e) => {
                  setTbSearch(e.target.value);
                  setTbPage(0);
                }}
                placeholder="Tìm theo tiêu đề hoặc nội dung thông báo..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#167A59] focus:bg-white"
              />
            </div>
            <select
              value={tbTargetFilter}
              onChange={(e) => {
                setTbTargetFilter(e.target.value);
                setTbPage(0);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả đối tượng</option>
              <option value="tatca">Tất cả người dùng</option>
              <option value="sinhvien">Sinh viên</option>
              <option value="giangvien">Giảng viên</option>
              <option value="canhan">Cá nhân</option>
            </select>
            <select
              value={tbStatusFilter}
              onChange={(e) => {
                setTbStatusFilter(e.target.value);
                setTbPage(0);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="hienthi">Đang hiển thị</option>
              <option value="an">Đang ẩn</option>
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative lg:col-span-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setYcPage(0);
                }}
                placeholder="Tìm MSSV, tên sinh viên, tiêu đề hoặc nội dung..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#167A59] focus:bg-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setYcPage(0);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="cho_xu_ly">Chờ xử lý</option>
              <option value="dang_xu_ly">Đang xử lý</option>
              <option value="da_xu_ly">Đã xử lý</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setYcPage(0);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả loại yêu cầu</option>
              {requestTypes.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* NỘI DUNG */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-xs text-slate-400">
          Đang tải dữ liệu...
        </div>
      ) : tab === 'thongbao' ? (
        <div className="space-y-3">
          {thongbaos.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-xs text-slate-400">
              Không có thông báo phù hợp với bộ lọc.
            </div>
          ) : (
            pagedThongbaos.map((tb) => {
              const targetLabel = TARGET_META[tb.doituongnhan] || tb.doituongnhan;
              const isVisible = tb.trangthai === 'hienthi';
              return (
                <article
                  key={tb.matb}
                  className={`rounded-2xl border bg-white p-5 shadow-2xs transition hover:border-[#CBE9D9] space-y-2.5 ${
                    isVisible ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-85'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="min-w-0 flex-1 text-sm font-bold text-[#0B3B2C]">{tb.tieudetb}</h2>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleTbStatus(tb)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                          isVisible
                            ? 'border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                        title={isVisible ? 'Ẩn thông báo' : 'Hiển thị thông báo'}
                      >
                        {isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{isVisible ? 'Ẩn' : 'Hiện'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTbModal({
                            mode: 'edit',
                            data: {
                              matb: tb.matb,
                              tieudetb: tb.tieudetb,
                              noidungtb: tb.noidungtb,
                              doituongnhan: tb.doituongnhan,
                              trangthai: tb.trangthai,
                              manguoinhan: tb.manguoinhan || '',
                            },
                          })
                        }
                        className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-[#E5F4EC] hover:text-[#167A59]"
                        title="Sửa thông báo"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTb(tb.matb)}
                        className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                        title="Xóa thông báo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <p className="whitespace-pre-line text-xs leading-6 text-slate-600">{tb.noidungtb}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-slate-500">
                    <span>
                      Người tạo: <strong className="text-slate-700">{tb.ten_nguoitao || tb.nguoitao}</strong>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span>
                      Đối tượng nhận:{' '}
                      <strong className="text-[#167A59]">
                        {targetLabel}
                        {tb.doituongnhan === 'canhan' && tb.ten_nguoinhan
                          ? ` (${tb.ten_nguoinhan} - ${tb.manguoinhan})`
                          : ''}
                      </strong>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span>{formatDateTime(tb.thoidiemtb)}</span>
                  </div>
                </article>
              );
            })
          )}

          <PaginationBar
            total={thongbaos.length}
            unitLabel="thông báo"
            page={safeTbPage}
            pageCount={tbPageCount}
            onPageChange={setTbPage}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {yeucaus.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-xs text-slate-400">
              Không có yêu cầu hỗ trợ nào phù hợp với bộ lọc.
            </div>
          ) : (
            pagedYeucaus.map((yc) => {
              const st = SUPPORT_STATUS[yc.trangthaixuly] || SUPPORT_STATUS.cho_xu_ly;
              return (
                <article
                  key={yc.mayc}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3 hover:border-[#CBE9D9] transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="min-w-0 flex-1 text-sm font-bold text-[#0B3B2C]">{yc.tieudeyc}</h2>
                    <button
                      type="button"
                      onClick={() =>
                        setReplyModal({
                          mayc: yc.mayc,
                          tieudeyc: yc.tieudeyc,
                          noidungyc: yc.noidungyc,
                          tensv: yc.tensv || yc.masv,
                          masv: yc.masv,
                          malop_sv: yc.malop_sv,
                          tenkhoa_sv: yc.tenkhoa_sv,
                          trangthaixuly: yc.trangthaixuly,
                          noidungphanhoi: yc.noidungphanhoi || '',
                        })
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#167A59] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#116146] cursor-pointer"
                    >
                      <MessageSquareReply size={14} /> Phản hồi / Cập nhật
                    </button>
                  </div>

                  <div className="rounded-xl bg-[#F4FAF6] p-3.5 text-xs leading-6 text-[#0B3B2C]">
                    {yc.noidungyc}
                  </div>

                  {yc.noidungphanhoi && (
                    <div className="rounded-xl border border-[#CBE9D9]/60 bg-[#E5F4EC]/50 p-3.5 text-xs">
                      <p className="mb-1 text-[11px] font-bold text-[#167A59]">
                        Phản hồi của Quản trị viên {yc.ten_admin ? `(${yc.ten_admin})` : ''}
                        {yc.thoidiemxuly ? ` • ${formatDateTime(yc.thoidiemxuly)}` : ''}
                      </p>
                      <p className="whitespace-pre-line leading-6 text-[#0B3B2C]">{yc.noidungphanhoi}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-slate-500">
                    <span>
                      Người gửi: <strong className="text-[#0B3B2C]">{yc.tensv || yc.masv}</strong> ({yc.masv})
                    </span>
                    {(yc.malop_sv || yc.tenkhoa_sv) && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span>{[yc.malop_sv, yc.tenkhoa_sv].filter(Boolean).join(' · ')}</span>
                      </>
                    )}
                    {yc.email_sv && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span>{yc.email_sv}</span>
                      </>
                    )}
                    {yc.sdt_sv && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span>{yc.sdt_sv}</span>
                      </>
                    )}
                    <span className="text-slate-300">•</span>
                    <span>
                      Loại: <strong className="text-slate-700">{yc.loaiyc}</strong>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span>
                      Trạng thái: <strong className={st.color}>{st.label}</strong>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span>{formatDateTime(yc.thoidiemyc)}</span>
                  </div>
                </article>
              );
            })
          )}

          <PaginationBar
            total={yeucaus.length}
            unitLabel="yêu cầu hỗ trợ"
            page={safeYcPage}
            pageCount={ycPageCount}
            onPageChange={setYcPage}
          />
        </div>
      )}

      {/* MODAL THÔNG BÁO */}
      {tbModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveTb} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0B3B2C]">
                {tbModal.mode === 'add' ? 'Tạo thông báo mới' : `Chỉnh sửa thông báo #${tbModal.data.matb}`}
              </h3>
              <button type="button" onClick={() => setTbModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tiêu đề thông báo *</label>
              <input
                required
                maxLength={200}
                value={tbModal.data.tieudetb}
                onChange={(e) => setTbModal((m) => ({ ...m, data: { ...m.data, tieudetb: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Đối tượng nhận *</label>
                <select
                  value={tbModal.data.doituongnhan}
                  onChange={(e) => setTbModal((m) => ({ ...m, data: { ...m.data, doituongnhan: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="tatca">Tất cả người dùng</option>
                  <option value="sinhvien">Sinh viên</option>
                  <option value="giangvien">Giảng viên</option>
                  <option value="canhan">Cá nhân cụ thể</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
                <select
                  value={tbModal.data.trangthai}
                  onChange={(e) => setTbModal((m) => ({ ...m, data: { ...m.data, trangthai: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="hienthi">Hiển thị</option>
                  <option value="an">Ẩn</option>
                </select>
              </div>
            </div>
            {tbModal.data.doituongnhan === 'canhan' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Người nhận cụ thể *</label>
                <select
                  required
                  value={tbModal.data.manguoinhan}
                  onChange={(e) => setTbModal((m) => ({ ...m, data: { ...m.data, manguoinhan: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">-- Chọn người nhận --</option>
                  {users.map((u) => (
                    <option key={u.manguoidung} value={u.manguoidung}>
                      {u.tennguoidung} ({u.manguoidung} · {u.quyen})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nội dung thông báo *</label>
              <textarea
                required
                rows={5}
                value={tbModal.data.noidungtb}
                onChange={(e) => setTbModal((m) => ({ ...m, data: { ...m.data, noidungtb: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setTbModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : tbModal.mode === 'add' ? 'Phát thông báo' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PHẢN HỒI YÊU CẦU HỖ TRỢ */}
      {replyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveReply} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0B3B2C]">Phản hồi yêu cầu #{replyModal.mayc}</h3>
              <button type="button" onClick={() => setReplyModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl bg-[#F4FAF6] p-3.5 text-xs space-y-1">
              <p className="font-bold text-[#0B3B2C]">{replyModal.tieudeyc}</p>
              <p className="text-[11px] text-slate-500">
                {replyModal.tensv} ({replyModal.masv})
                {replyModal.malop_sv ? ` · Lớp ${replyModal.malop_sv}` : ''}
                {replyModal.tenkhoa_sv ? ` · ${replyModal.tenkhoa_sv}` : ''}
              </p>
              <p className="pt-1 leading-5 text-slate-700">{replyModal.noidungyc}</p>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Mẫu phản hồi nhanh
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr.label}
                    type="button"
                    onClick={() =>
                      setReplyModal((m) => ({
                        ...m,
                        trangthaixuly: qr.status,
                        noidungphanhoi: qr.text,
                      }))
                    }
                    className="rounded-lg border border-[#CBE9D9] bg-[#F4FAF6] px-2.5 py-1 text-[11px] font-semibold text-[#167A59] hover:bg-[#E5F4EC]"
                  >
                    + {qr.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái xử lý</label>
              <select
                value={replyModal.trangthaixuly}
                onChange={(e) => setReplyModal((m) => ({ ...m, trangthaixuly: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="cho_xu_ly">Chờ xử lý</option>
                <option value="dang_xu_ly">Đang xử lý</option>
                <option value="da_xu_ly">Đã xử lý</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nội dung phản hồi cho sinh viên</label>
              <textarea
                rows={4}
                placeholder="Nhập nội dung giải đáp hoặc chọn mẫu phản hồi nhanh phía trên..."
                value={replyModal.noidungphanhoi}
                onChange={(e) => setReplyModal((m) => ({ ...m, noidungphanhoi: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setReplyModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : 'Lưu phản hồi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
