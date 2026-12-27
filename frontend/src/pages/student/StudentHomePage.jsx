import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  FileText,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import bannerImg from '../../assets/images/banner.png';

const GUIDE_DOCUMENT_URL = '/huong-dan-khao-sat-sinh-vien.html';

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
  const [notifPage, setNotifPage] = useState(1);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [recentTab, setRecentTab] = useState('all');

  const NOTIF_PAGE_SIZE = 2;

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [profileRes, surveysRes, termsRes, notifsRes] = await Promise.allSettled([
        axiosClient.get('/student/profile'),
        axiosClient.get('/student/surveys'),
        axiosClient.get('/student/surveys/terms'),
        axiosClient.get('/student/notifications?limit=50'),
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
    const list =
      recentTab === 'completed'
        ? completedSurveys
        : recentTab === 'expired'
        ? expiredSurveys
        : [...completedSurveys, ...expiredSurveys];

    return [...list]
      .sort((a, b) => {
        const timeA = new Date(a.thoigiangui || a.tgketthuc || 0).getTime() || 0;
        const timeB = new Date(b.thoigiangui || b.tgketthuc || 0).getTime() || 0;
        return timeB - timeA;
      })
      .slice(0, 3);
  }, [recentTab, completedSurveys, expiredSurveys]);

  const notifTotalPages = Math.max(1, Math.ceil(notifications.length / NOTIF_PAGE_SIZE));
  const safeNotifPage = Math.min(notifPage, notifTotalPages);
  const paginatedNotifications = useMemo(() => {
    const start = (safeNotifPage - 1) * NOTIF_PAGE_SIZE;
    return notifications.slice(start, start + NOTIF_PAGE_SIZE);
  }, [notifications, safeNotifPage]);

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
      {/* 1. BANNER CHÀO MỪNG & HÀNH ĐỘNG NHANH */}
      <section className="relative overflow-hidden rounded-2xl border border-[#CBE9D9] bg-[#E5F4EC] shadow-xs">
        <img
          src={bannerImg}
          alt="Banner Khảo sát học phần sinh viên TVU"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        {/* Lớp chuyển sắc dịu bên trái giúp chữ luôn sắc nét trên mọi kích thước màn hình */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#E5F4EC]/95 via-[#E5F4EC]/85 to-transparent md:from-[#E5F4EC]/90 md:via-[#E5F4EC]/45 md:to-transparent"
        />

        <div className="relative z-10 flex min-h-[200px] flex-col justify-center p-6 sm:min-h-[235px] sm:p-8 lg:min-h-[260px] lg:p-10">
          <div className="max-w-lg">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0B3B2C] sm:text-3xl">
              Xin chào, {studentInfo.tennguoidung}
            </h1>
            <p className="mt-2 text-xs leading-relaxed font-medium text-[#0B3B2C]/80 sm:text-sm">
              Hãy dành chút thời gian khảo sát để nâng cao chất lượng giảng dạy!
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/student/surveys')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#167A59] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#116146] active:scale-[0.99] cursor-pointer sm:text-sm"
              >
                <span>Bắt đầu khảo sát ngay</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

    
      

      

      {/* 3. THÔNG BÁO MỚI & HƯỚNG DẪN */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-7">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E5F4EC] text-[#167A59]">
                  <Bell size={16} />
                </span>
                <h2 className="text-sm font-bold text-[#0B3B2C]">
                  Thông báo mới
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {notifications.length} thông báo
              </span>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {paginatedNotifications.length > 0 ? (
                paginatedNotifications.map((notif) => (
                  <div
                    key={notif.matb}
                    onClick={() => setSelectedNotif(notif)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNotif(notif);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-[#CBE9D9] hover:bg-[#CBE9D9]/45"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#0B3B2C] leading-snug">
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
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedNotif(notif);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#167A59] hover:text-[#116146] hover:underline cursor-pointer"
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

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-[11px] font-medium text-slate-500">
              Trang <strong className="text-[#0B3B2C]">{safeNotifPage}</strong> / {notifTotalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Trang thông báo trước"
                disabled={safeNotifPage <= 1}
                onClick={() => setNotifPage((p) => Math.max(1, p - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBE9D9] bg-white text-[#167A59] transition hover:bg-[#E5F4EC] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                aria-label="Trang thông báo tiếp theo"
                disabled={safeNotifPage >= notifTotalPages}
                onClick={() => setNotifPage((p) => Math.min(notifTotalPages, p + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBE9D9] bg-white text-[#167A59] transition hover:bg-[#E5F4EC] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#CBE9D9] bg-gradient-to-br from-[#E5F4EC]/75 via-white to-[#F4FAF6] p-5 shadow-xs lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 border-b border-[#CBE9D9]/70 pb-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#167A59] text-white">
                <Compass size={16} />
              </span>
              <h2 className="text-sm font-bold text-[#0B3B2C]">
                Hướng dẫn và Quy định Khảo sát
              </h2>
            </div>

            <div className="mt-3.5 space-y-3 text-xs text-slate-600">
              <p className="leading-relaxed">
                Khảo sát ý kiến sinh viên là hoạt động thường niên nhằm nâng cao chất lượng giảng dạy và dịch vụ đào tạo tại <strong>Trường Kỹ thuật và Công nghệ -Đại học Trà Vinh</strong>.
              </p>

              <div className="space-y-2 rounded-xl bg-white/80 p-3.5 border border-[#CBE9D9]/60">
                <div className="flex items-start gap-2">
                  <span className="w-4 shrink-0 text-center text-xs font-extrabold leading-snug text-[#0B3B2C]">
                    1.
                  </span>
                  <p className="text-[11px] leading-snug">
                    <strong>Đánh giá trung thực:</strong> Đánh giá khách quan theo trải nghiệm học tập thực tế của bạn.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-4 shrink-0 text-center text-xs font-extrabold leading-snug text-[#0B3B2C]">
                    2.
                  </span>
                  <p className="text-[11px] leading-snug">
                    <strong>Bảo mật danh tính 100%:</strong> Giảng viên chỉ xem được điểm tổng hợp, hoàn toàn không biết người đánh giá.
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-4 shrink-0 text-center text-xs font-extrabold leading-snug text-[#0B3B2C]">
                    3.
                  </span>
                  <p className="text-[11px] leading-snug">
                    <strong>Hoàn thành đúng hạn:</strong> Thực hiện khảo sát trong thời gian đợt khảo sát đang mở.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#CBE9D9]/70">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#167A59] py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-[#116146] transition"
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
            <span className="h-5 w-1.5 rounded-full bg-[#167A59]" />
            <h2 className="text-base font-bold text-[#0B3B2C]">Khảo sát gần đây</h2>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setRecentTab('all')}
              className={`rounded-lg px-3 py-1 transition ${
                recentTab === 'all'
                  ? 'bg-white text-[#167A59] shadow-2xs font-semibold'
                  : 'hover:text-[#0B3B2C]'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => setRecentTab('completed')}
              className={`rounded-lg px-3 py-1 transition ${
                recentTab === 'completed'
                  ? 'bg-white text-[#167A59] shadow-2xs font-semibold'
                  : 'hover:text-[#0B3B2C]'
              }`}
            >
              Đã hoàn thành ({completedSurveys.length})
            </button>
            <button
              type="button"
              onClick={() => setRecentTab('expired')}
              className={`rounded-lg px-3 py-1 transition ${
                recentTab === 'expired'
                  ? 'bg-white text-[#167A59] shadow-2xs font-semibold'
                  : 'hover:text-[#0B3B2C]'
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
                    <td className="px-5 py-3.5 font-mono font-bold text-[#0B3B2C]">
                      {item.mahocphan}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#0B3B2C]">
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
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:text-[#167A59]"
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

      {/* MODAL CHI TIẾT THÔNG BÁO */}
      {selectedNotif && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-notif-detail-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedNotif(null);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#CBE9D9] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#CBE9D9]/80 bg-[#E5F4EC] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#167A59] text-white">
                  <Bell size={18} />
                </span>
                <div>
                  <h2
                    id="student-notif-detail-title"
                    className="text-sm font-bold text-[#0B3B2C]"
                  >
                    Chi tiết thông báo
                  </h2>
                  <p className="mt-0.5 text-[11px] font-medium text-[#167A59]">
                    {selectedNotif.doituongnhan === 'canhan'
                      ? 'Thông báo cá nhân'
                      : selectedNotif.doituongnhan === 'sinhvien'
                      ? 'Dành cho Sinh viên'
                      : 'Thông báo chung'}{' '}
                    • #{selectedNotif.matb}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotif(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/70 hover:text-[#0B3B2C] cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <h3 className="text-base font-bold leading-snug text-[#0B3B2C]">
                  {selectedNotif.tieudetb}
                </h3>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Clock size={12} className="text-[#167A59]" />
                  <span>Đăng lúc: {formatDate(selectedNotif.thoidiemtb)}</span>
                </div>
              </div>

              <div className="max-h-[45vh] overflow-y-auto rounded-xl border border-[#CBE9D9]/70 bg-[#F4FAF6] p-4">
                <p className="whitespace-pre-line text-xs leading-relaxed text-[#0B3B2C] sm:text-[13px]">
                  {selectedNotif.noidungtb}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-slate-100 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSelectedNotif(null)}
                className="rounded-xl bg-[#167A59] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#116146] cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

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
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h2 id="student-guide-title" className="text-sm font-bold text-[#0B3B2C] sm:text-base">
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
                Tài liệu hướng dẫn chính thức dành cho sinh viên TVU
              </span>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="ml-auto rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#116146]"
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
