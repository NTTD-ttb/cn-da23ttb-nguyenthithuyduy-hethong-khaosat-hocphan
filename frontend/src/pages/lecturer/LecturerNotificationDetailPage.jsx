import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Bell, Clock, User } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function LecturerNotificationDetailPage() {
  const { matb } = useParams();
  const navigate = useNavigate();
  const [notif, setNotif] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    axiosClient
      .get(`/lecturer/notifications/${matb}`)
      .then((res) => {
        if (!active) return;
        setNotif(res?.data || res);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.detail || 'Không thể tải nội dung thông báo.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [matb]);

  const formatDateTime = (value) => {
    if (!value) return 'Chưa cập nhật';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleString('vi-VN');
  };

  return (
    <div className="space-y-5 pb-8">
      <button
        type="button"
        onClick={() => navigate('/lecturer/home')}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#253B3C] transition hover:border-[#69C9BD] hover:text-[#087F8C]"
      >
        <ArrowLeft size={14} />
        <span>Quay lại Trang chủ</span>
      </button>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Đang tải thông báo...
        </div>
      ) : error || !notif ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <AlertCircle className="mx-auto text-rose-600" size={28} />
          <p className="mt-3 text-sm font-bold text-rose-800">Không tìm thấy thông báo</p>
          <p className="mt-1 text-xs text-rose-700">{error}</p>
        </div>
      ) : (
        <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="border-b border-slate-100 bg-[#D9F3EF]/50 px-6 py-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#087F8C] text-white">
                <Bell size={20} />
              </span>
              <div className="space-y-2">
                <h1 className="text-lg font-bold text-[#253B3C] sm:text-xl leading-snug">
                  {notif.tieudetb}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} className="text-[#087F8C]" />
                    {formatDateTime(notif.thoidiemtb)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <User size={13} className="text-[#087F8C]" />
                    Người đăng: <strong>{notif.ten_nguoitao || 'Quản trị viên'}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 py-6">
            <p className="whitespace-pre-wrap text-sm leading-7 text-[#253B3C]">
              {notif.noidungtb}
            </p>
          </div>
        </article>
      )}
    </div>
  );
}
