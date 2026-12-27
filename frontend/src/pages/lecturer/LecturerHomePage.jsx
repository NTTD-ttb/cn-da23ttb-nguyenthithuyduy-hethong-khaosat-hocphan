import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Clock,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../contexts/AuthContext';

export default function LecturerHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="space-y-6 pb-8">
      {/* BANNER GIỚI THIỆU HỆ THỐNG */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#167A59] to-[#0B3B2C] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E5F4EC]">
              <GraduationCap size={17} />
              <span>Cổng thông tin Giảng viên • Đại học Trà Vinh</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Xin chào, {user?.tennguoidung || 'Quý Giảng viên'}
            </h1>
            <p className="text-xs leading-relaxed text-white/90 sm:text-sm">
              Chào mừng Quý Giảng viên đến với <strong>Hệ thống Thu thập và Phân tích Thông minh Phản hồi Sinh viên về Học phần</strong>. Hệ thống hỗ trợ theo dõi danh sách học phần phụ trách, tổng hợp kết quả đánh giá định lượng, phân tích cảm xúc – chủ đề từ nhận xét văn bản bằng mô hình AI (<strong>PhoBERT & mDeBERTa-v3</strong>) và đề xuất cải thiện giảng dạy bằng <strong>Gemini AI</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#E5F4EC]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} />
                Phản hồi sinh viên ẩn danh 100%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={15} />
                Phân tích NLP & Gợi ý cải thiện tự động
              </span>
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
          ) : notifications.length > 0 ? (
            notifications.map((notif) => (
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
      </section>
    </div>
  );
}
