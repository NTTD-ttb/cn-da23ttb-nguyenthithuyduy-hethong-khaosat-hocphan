import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../contexts/AuthContext';
import lecturerBannerImg from '../../assets/images/banner_giangvien.png';

const NOTIFS_PER_PAGE = 5;

export default function LecturerHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifPage, setNotifPage] = useState(1);

  useEffect(() => {
    axiosClient
      .get('/lecturer/notifications/')
      .then((res) => {
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        setNotifications(list);
      })
      .catch((err) => {
        console.error('Lỗi tải thông báo giảng viên:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const formatDate = (value) => {
    if (!value) return 'Gần đây';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const notifTotalPages = Math.max(1, Math.ceil(notifications.length / NOTIFS_PER_PAGE));
  const safeNotifPage = Math.min(notifPage, notifTotalPages);
  const paginatedNotifications = notifications.slice(
    (safeNotifPage - 1) * NOTIFS_PER_PAGE,
    safeNotifPage * NOTIFS_PER_PAGE
  );

  return (
    <div className="space-y-6 pb-8">
      {/* BANNER CHÀO MỪNG GIẢNG VIÊN */}
      <section className="relative overflow-hidden rounded-2xl border border-[#CBE9D9] bg-[#E5F4EC] shadow-xs">
        <img
          src={lecturerBannerImg}
          alt="Banner Cổng thông tin Giảng viên TVU"
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#E5F4EC]/95 via-[#E5F4EC]/80 to-transparent md:from-[#E5F4EC]/75 md:via-[#E5F4EC]/30 md:to-transparent"
        />

        <div className="relative z-10 flex min-h-[200px] flex-col justify-center p-6 sm:min-h-[235px] sm:p-8 lg:min-h-[260px] lg:p-10">
          <div className="max-w-lg">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0B3B2C] sm:text-3xl">
              Xin chào, {user?.tennguoidung || 'Quý Giảng viên'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed font-medium text-[#0B3B2C]/80 sm:text-sm">
              Theo dõi kết quả đánh giá của sinh viên để nâng cao chất lượng giảng dạy.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/lecturer/results')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#167A59] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#116146] active:scale-[0.99] cursor-pointer sm:text-sm"
              >
                <span>Xem kết quả khảo sát</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* DANH SÁCH THÔNG BÁO */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <Bell size={18} />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#0B3B2C]">Thông báo từ Nhà trường</h2>
              <p className="text-xs text-slate-500">
                Nhấn vào từng thông báo để xem đầy đủ nội dung chi tiết.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {notifications.length} thông báo
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Đang tải thông báo...
            </div>
          ) : paginatedNotifications.length > 0 ? (
            paginatedNotifications.map((notif) => (
              <button
                key={notif.matb}
                type="button"
                onClick={() => navigate(`/lecturer/notifications/${notif.matb}`)}
                className="group w-full rounded-xl border border-slate-200/80 bg-[#F4FAF6]/60 p-4 text-left transition hover:border-[#CBE9D9] hover:bg-[#E5F4EC]/40 cursor-pointer"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <h3 className="text-sm font-bold text-[#0B3B2C] group-hover:text-[#167A59] transition">
                    {notif.tieudetb}
                  </h3>
                  <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                    <Clock size={12} />
                    {formatDate(notif.thoidiemtb)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {notif.noidungtb}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Người đăng: {notif.ten_nguoitao || 'Quản trị viên'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#167A59] group-hover:text-[#116146]">
                    Xem chi tiết
                    <ChevronRight size={14} />
                  </span>
                </div>
              </button>
            ))
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              Hiện tại chưa có thông báo nào dành cho giảng viên.
            </div>
          )}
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
      </section>
    </div>
  );
}
