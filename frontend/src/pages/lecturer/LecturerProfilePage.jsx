import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  EyeOff,
  Key,
  Lock,
  Mail,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function LecturerProfilePage() {
  const [profile, setProfile] = useState({
    manguoidung: '',
    tennguoidung: '',
    email: '',
    sdt: '',
    url_anh: '',
    makhoa: '',
    tenkhoa: '',
  });
  const [initialPhone, setInitialPhone] = useState('');
  const [phone, setPhone] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    axiosClient
      .get('/lecturer/profile')
      .then((res) => {
        const data = res?.data || res;
        setProfile(data);
        setPhone(data.sdt || '');
        setInitialPhone(data.sdt || '');
        setError('');
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Không thể tải hồ sơ giảng viên.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const hasMinLength = newPassword.length >= 8;
  const hasUpperAndNumber = /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword);
  const hasSpecialChar = /[@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await axiosClient.put('/lecturer/profile', { sdt: phone });
      const updated = res?.data || res;
      setProfile(updated);
      setPhone(updated.sdt || '');
      setInitialPhone(updated.sdt || '');
      showToast('Cập nhật số điện thoại liên hệ thành công!');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể cập nhật thông tin.', true);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) return showToast('Vui lòng nhập mật khẩu hiện tại!', true);
    if (!hasMinLength) return showToast('Mật khẩu mới phải có tối thiểu 8 ký tự!', true);
    if (newPassword !== confirmPassword) return showToast('Mật khẩu xác nhận không khớp!', true);

    setChangingPassword(true);
    try {
      await axiosClient.patch('/lecturer/change-password', {
        old_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      showToast('Đổi mật khẩu tài khoản thành công!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi đổi mật khẩu, vui lòng kiểm tra lại!', true);
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Đang tải hồ sơ giảng viên...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <AlertCircle className="mx-auto text-rose-600" size={28} />
        <p className="mt-2 text-sm font-semibold text-rose-800">{error}</p>
      </div>
    );
  }

  const initials = (profile.tennguoidung || 'GV')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0])
    .join('');

  return (
    <div className="space-y-6 pb-12">
      {toast && (
        <div
          className={`fixed top-20 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.isError ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* BANNER HỒ SƠ */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="bg-[#087F8C] px-6 py-2.5 text-[11px] font-semibold tracking-wider text-white uppercase">
          THÔNG TIN GIẢNG VIÊN
        </div>
        <div className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-slate-200 bg-gradient-to-br from-[#D9F3EF] to-[#69C9BD]/40 text-2xl font-bold text-[#087F8C]">
              {profile.url_anh ? (
                <img src={profile.url_anh} alt={profile.tennguoidung} className="h-full w-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#087F8C] text-white shadow-sm">
              <Camera size={13} />
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#253B3C]">{profile.tennguoidung}</h2>
            <p className="font-mono text-xs font-semibold text-slate-600">
              Mã giảng viên: {profile.manguoidung}
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <Building2 size={14} className="text-[#087F8C]" />
              <strong>{profile.tenkhoa || 'Chưa cập nhật khoa'}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* 2 CỘT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-7">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F3EF] text-[#087F8C]">
                  <User size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#253B3C]">Thông tin cá nhân & Liên hệ</h3>
                  <p className="text-[11px] text-slate-400">Hồ sơ giảng viên từ hệ thống</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087F8C]">
                <Lock size={12} />
                Được xác thực TVU
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Họ và tên</label>
                <input
                  type="text"
                  value={profile.tennguoidung}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 px-3.5 text-xs font-medium text-slate-700 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Mã giảng viên</label>
                <input
                  type="text"
                  value={profile.manguoidung}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 px-3.5 text-xs font-medium text-slate-700 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Khoa công tác</label>
              <input
                type="text"
                value={profile.tenkhoa || ''}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 px-3.5 text-xs font-medium text-slate-700 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email trường cấp</label>
              <div className="relative">
                <input
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-8 text-xs font-medium text-slate-700 cursor-not-allowed"
                />
                <Mail size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Số điện thoại liên hệ
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={phone}
                  maxLength={15}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Nhập số điện thoại..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs font-medium text-[#253B3C] outline-none transition focus:border-[#087F8C] focus:ring-2 focus:ring-[#69C9BD]/30"
                />
                <Edit2 size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPhone(initialPhone)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy thay đổi
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-5 py-2 text-xs font-bold text-white hover:bg-[#16A6A1] disabled:opacity-60"
              >
                <Save size={13} />
                <span>{savingProfile ? 'Đang lưu...' : 'Lưu cập nhật thông tin'}</span>
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-5">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F3EF] text-[#087F8C]">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#253B3C]">Bảo mật & Đổi mật khẩu</h3>
                  <p className="text-[11px] text-slate-400">Cập nhật định kỳ để bảo vệ tài khoản</p>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Mật khẩu hiện tại *</label>
              <div className="relative">
                <input
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs text-[#253B3C] outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#69C9BD]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showCurrentPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Mật khẩu mới *</label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs text-[#253B3C] outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#69C9BD]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Xác nhận mật khẩu mới *</label>
              <div className="relative">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs text-[#253B3C] outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#69C9BD]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showConfirmPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1.5 text-[11px]">
              <p className={hasMinLength ? 'text-emerald-600 font-medium' : 'text-slate-500'}>
                • Tối thiểu 8 ký tự
              </p>
              <p className={hasUpperAndNumber ? 'text-emerald-600 font-medium' : 'text-slate-500'}>
                • Có chữ hoa và số
              </p>
              <p className={hasSpecialChar ? 'text-emerald-600 font-medium' : 'text-slate-500'}>
                • Có ký tự đặc biệt
              </p>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Clock size={12} />
                Bảo mật bcrypt
              </span>
              <button
                type="submit"
                disabled={changingPassword}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-5 py-2 text-xs font-bold text-white hover:bg-[#16A6A1] disabled:opacity-60"
              >
                <Key size={13} />
                <span>{changingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
