import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  FileText,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const GUIDE_DOCUMENT_URL =
  'https://docs.google.com/document/d/1vKvC9C6VXi0r0yC5fMYmZ28qcIwhqphZ/edit?usp=drive_link&ouid=116555884419031655025&rtpof=true&sd=true';

const getGoogleDrivePreviewUrl = (url) => {
  if (!url) return '';
  const documentMatch = url.match(/docs\.google\.com\/document\/d\/([^/?]+)/);
  if (documentMatch) return `https://docs.google.com/document/d/${documentMatch[1]}/preview`;
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  if (fileMatch) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  const idMatch = url.match(/[?&]id=([^&]+)/);
  if (idMatch) return `https://drive.google.com/file/d/${idMatch[1]}/preview`;
  return url;
};

export default function StudentHomePage() {
  const navigate = useNavigate();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const guidePreviewUrl = getGoogleDrivePreviewUrl(GUIDE_DOCUMENT_URL);

  const [studentInfo, setStudentInfo] = useState({
    tennguoidung: 'Sinh viên',
    manguoidung: '',
  });
  const [terms, setTerms] = useState([]);
  const [selectedTermId, setSelectedTermId] = useState('');
  const [allSurveys, setAllSurveys] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [recentTab, setRecentTab] = useState('all');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [profileRes, surveysRes, termsRes, notifsRes] = await Promise.allSettled([
        axiosClient.get('/student/profile'),
        axiosClient.get('/student/surveys'),
        axiosClient.get('/student/surveys/terms'),
        axiosClient.get('/student/notifications?limit=5'),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value) {
        const p = profileRes.value?.data !== undefined ? profileRes.value.data : profileRes.value;
        if (p && (p.tennguoidung || p.manguoidung)) {
          setStudentInfo({
            tennguoidung: p.tennguoidung || 'Sinh viên',
            manguoidung: p.manguoidung || '',
          });
        }
      }

      if (termsRes.status === 'fulfilled' && termsRes.value) {
        const termList = Array.isArray(termsRes.value)
          ? termsRes.value
          : Array.isArray(termsRes.value?.data)
          ? termsRes.value.data
          : [];
        setTerms(termList);

        const now = new Date();
        let defaultTerm = termList.find((t) => {
          if (!t.ngaybatdau || !t.ngayketthuc) return false;
          const start = new Date(t.ngaybatdau);
          const end = new Date(t.ngayketthuc);
          end.setHours(23, 59, 59, 999);
          return now >= start && now <= end;
        });
        if (!defaultTerm && termList.length > 0) defaultTerm = termList[0];
        if (defaultTerm) setSelectedTermId(String(defaultTerm.mahocky));
      }

      if (surveysRes.status === 'fulfilled' && surveysRes.value) {
        const list = Array.isArray(surveysRes.value)
          ? surveysRes.value
          : Array.isArray(surveysRes.value?.data)
          ? surveysRes.value.data
          : [];
        setAllSurveys(list);
      }

      if (notifsRes.status === 'fulfilled' && notifsRes.value) {
        const notifList = Array.isArray(notifsRes.value)
          ? notifsRes.value
          : Array.isArray(notifsRes.value?.data)
          ? notifsRes.value.data
          : [];
        setNotifications(notifList);
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu trang chủ:', err);
    }
  };

  const scopedSurveys = useMemo(() => {
    if (!selectedTermId || selectedTermId === 'all') return allSurveys;
    return allSurveys.filter((s) => String(s.mahocky) === String(selectedTermId));
  }, [allSurveys, selectedTermId]);

  const completedSurveys = useMemo(
    () => scopedSurveys.filter((s) => s.trangthai === 'da_hoan_thanh'),
    [scopedSurveys]
  );

  const openSurveys = useMemo(
    () => scopedSurveys.filter((s) => s.trangthai === 'chua_lam' || s.trangthai === 'dang_lam'),
    [scopedSurveys]
  );

  const expiredSurveys = useMemo(
    () => scopedSurveys.filter((s) => s.trangthai === 'da_het_han'),
    [scopedSurveys]
  );

  const stats = useMemo(() => {
    const total = scopedSurveys.length;
    const completed = completedSurveys.length;
    const open = openSurveys.length;
    const expired = expiredSurveys.length;
    const rate = total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;
    return { total, completed, open, expired, rate };
  }, [scopedSurveys, completedSurveys, openSurveys, expiredSurveys]);

  const filteredRecentSurveys = useMemo(() => {
    if (recentTab === 'completed') return completedSurveys;
    if (recentTab === 'expired') return expiredSurveys;
    return [...completedSurveys, ...expiredSurveys];
  }, [recentTab, completedSurveys, expiredSurveys]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Gần đây';
    try {
      return new Date(dateStr).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* 1. LỜI CHÀO & COMBOBOX HỌC KỲ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#253B3C] sm:text-3xl">
            Xin chào, {studentInfo.tennguoidung}{' '}
            <span className="inline-block animate-bounce">👋</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Chào mừng bạn quay trở lại. Hãy dành chút thời gian đánh giá các học phần để nâng cao chất lượng giảng dạy.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-[#69C9BD] bg-[#D9F3EF]/75 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <select
            value={selectedTermId}
            onChange={(e) => setSelectedTermId(e.target.value)}
            className="cursor-pointer bg-transparent text-xs font-bold text-[#087F8C] outline-none"
          >
            <option value="all" className="text-[#253B3C] bg-white">
              Tất cả học kỳ
            </option>
            {terms.map((t) => (
              <option key={t.mahocky} value={t.mahocky} className="text-[#253B3C] bg-white">
                {t.tenhocky} • Niên khóa {t.namhoc}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. HÀNG 3 THẺ KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Khảo sát đang mở</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D9F3EF] text-[#087F8C]">
              <FileText size={20} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-[#253B3C]">{stats.open}</span>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-rose-500">
            <AlertCircle size={14} />
            <span>
              {stats.open > 0
                ? 'Cần xử lý • Học phần cần đánh giá'
                : 'Bạn đã hoàn thành tất cả phiếu'}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Khảo sát đã hoàn thành</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-[#253B3C]">
              {stats.completed}{' '}
              <span className="text-xl font-medium text-slate-400">/ {stats.total}</span>
            </span>
          </div>
          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${stats.rate}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-emerald-600">Đạt {stats.rate}% tiến độ</span>
              <span className="text-slate-500">{stats.completed} môn hoàn tất</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Khảo sát đã hết hạn</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock size={20} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-[#253B3C]">{stats.expired}</span>
          </div>
          <div className="mt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span>Hạn chót học kỳ</span>
              <span className="text-amber-600 font-semibold">• Theo dõi tiến độ</span>
            </span>
          </div>
        </div>
      </div>

      {/* 3. THÔNG BÁO MỚI & HƯỚNG DẪN */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-7">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D9F3EF] text-[#087F8C]">
                  <Bell size={16} />
                </span>
                <h2 className="text-sm font-bold text-[#253B3C]">
                  Thông báo mới từ Nhà trường
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {notifications.length} thông báo
              </span>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {notifications.length > 0 ? (
                notifications.slice(0, 3).map((notif) => (
                  <div
                    key={notif.matb}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-[#69C9BD] hover:bg-[#D9F3EF]/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#253B3C] leading-snug">
                        {notif.tieudetb}
                      </h3>
                      <span className="flex shrink-0 items-center gap-1 text-[10px] text-slate-400">
                        <Clock size={11} />
                        {formatDate(notif.thoidiemtb)}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                      {notif.noidungtb}
                    </p>

                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => navigate('/student/support')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087F8C] hover:text-[#16A6A1] hover:underline"
                      >
                        <span>Xem chi tiết</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  Hiện tại không có thông báo mới nào từ nhà trường.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#69C9BD] bg-gradient-to-br from-[#D9F3EF]/75 via-white to-[#F5FBFA] p-5 shadow-xs lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 border-b border-[#69C9BD]/70 pb-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#087F8C] text-white">
                <Compass size={16} />
              </span>
              <h2 className="text-sm font-bold text-[#253B3C]">
                Hướng dẫn & Quy định Khảo sát
              </h2>
            </div>

            <div className="mt-3.5 space-y-3 text-xs text-slate-600">
              <p className="leading-relaxed">
                Khảo sát ý kiến sinh viên là hoạt động thường niên nhằm nâng cao chất lượng giảng dạy và dịch vụ đào tạo tại <strong>Đại học Trà Vinh</strong>.
              </p>

              <div className="space-y-2 rounded-xl bg-white/80 p-3.5 border border-[#69C9BD]/60">
                <div className="flex items-start gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#D9F3EF] text-[10px] font-bold text-[#087F8C]">
                    1
                  </span>
                  <p className="text-[11px] leading-snug">
                    <strong>Đánh giá trung thực:</strong> Đánh giá khách quan theo trải nghiệm học tập thực tế của bạn.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
                    2
                  </span>
                  <p className="text-[11px] leading-snug">
                    <strong>Bảo mật danh tính 100%:</strong> Giảng viên chỉ xem được điểm tổng hợp, hoàn toàn không biết người đánh giá.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">
                    3
                  </span>
                  <p className="text-[11px] leading-snug">
                    <strong>Hoàn thành đúng hạn:</strong> Thực hiện khảo sát trong thời gian đợt khảo sát đang mở.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#69C9BD]/70">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#087F8C] py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-[#16A6A1] transition"
            >
              <span>Xem hướng dẫn chi tiết</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* 4. KHẢO SÁT GẦN ĐÂY */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="h-5 w-1.5 rounded-full bg-[#087F8C]" />
            <h2 className="text-base font-bold text-[#253B3C]">Khảo sát gần đây</h2>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setRecentTab('all')}
              className={`rounded-lg px-3 py-1 transition ${
                recentTab === 'all'
                  ? 'bg-white text-[#087F8C] shadow-2xs font-semibold'
                  : 'hover:text-[#253B3C]'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => setRecentTab('completed')}
              className={`rounded-lg px-3 py-1 transition ${
                recentTab === 'completed'
                  ? 'bg-white text-[#087F8C] shadow-2xs font-semibold'
                  : 'hover:text-[#253B3C]'
              }`}
            >
              Đã hoàn thành ({completedSurveys.length})
            </button>
            <button
              type="button"
              onClick={() => setRecentTab('expired')}
              className={`rounded-lg px-3 py-1 transition ${
                recentTab === 'expired'
                  ? 'bg-white text-[#087F8C] shadow-2xs font-semibold'
                  : 'hover:text-[#253B3C]'
              }`}
            >
              Đã hết hạn ({expiredSurveys.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Mã HP</th>
                <th className="px-5 py-3.5">Tên học phần</th>
                <th className="px-5 py-3.5">Giảng viên</th>
                <th className="px-5 py-3.5">Thời gian</th>
                <th className="px-5 py-3.5 text-center">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredRecentSurveys.map((item) => {
                const isDone = item.trangthai === 'da_hoan_thanh';
                return (
                  <tr
                    key={`${item.madotks}-${item.mahocphan}`}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5 font-mono font-bold text-[#253B3C]">
                      {item.mahocphan}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#253B3C]">
                      {item.tenhocphan}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{item.tengiangvien}</td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {isDone
                        ? formatDate(item.thoigiangui || item.tgketthuc)
                        : formatDate(item.tgketthuc)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Đã hoàn thành
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                          Đã hết hạn
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {isDone ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/student/surveys/${item.madotks}/${encodeURIComponent(item.mahocphan)}`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:text-[#087F8C]"
                        >
                          <Eye size={13} />
                          <span>Xem lại phiếu</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Đã đóng</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredRecentSurveys.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Không có khảo sát nào trong danh mục này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL HƯỚNG DẪN */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-guide-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F3EF] text-[#087F8C]">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h2 id="student-guide-title" className="text-sm font-bold text-[#253B3C] sm:text-base">
                    Hướng dẫn thực hiện khảo sát học phần
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Tài liệu hướng dẫn dành cho sinh viên
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng hướng dẫn"
              >
                <X size={18} />
              </button>
            </div>

            <div className="min-h-0 flex-1 bg-slate-100 p-2 sm:p-3">
              {guidePreviewUrl ? (
                <iframe
                  title="Tài liệu hướng dẫn khảo sát"
                  src={guidePreviewUrl}
                  className="h-full w-full rounded-xl border border-slate-200 bg-white"
                  allow="fullscreen"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  Chưa có liên kết tài liệu hướng dẫn.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <span className="hidden text-[11px] text-slate-400 sm:block">
                Nội dung được tải trực tiếp từ Google Drive
              </span>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="ml-auto rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#16A6A1]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
