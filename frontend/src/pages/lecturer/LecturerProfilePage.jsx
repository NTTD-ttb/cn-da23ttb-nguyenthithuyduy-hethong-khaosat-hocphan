import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  EyeOff,
  Key,
  Link2,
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
  const [initialAvatarUrl, setInitialAvatarUrl] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarImgError, setAvatarImgError] = useState(false);

  const avatarInputRef = useRef(null);
  const infoSectionRef = useRef(null);
  const passwordSectionRef = useRef(null);
  const currentPwInputRef = useRef(null);
  const location = useLocation();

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
  const [reloadKey, setReloadKey] = useState(0);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    axiosClient
      .get('/lecturer/profile')
      .then((res) => {
        const data = res?.data || res;
        if (!active) return;
        setProfile(data);
        setPhone(data.sdt || '');
        setInitialPhone(data.sdt || '');
        setAvatarUrl(data.url_anh || '');
        setInitialAvatarUrl(data.url_anh || '');
        setAvatarImgError(false);
        setError('');
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.detail || 'Không thể tải hồ sơ giảng viên.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    const section = location.state?.section;
    if (!section || loading) return;

    if (section === 'password') {
      passwordSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => currentPwInputRef.current?.focus(), 200);
    } else if (section === 'info') {
      infoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [location.state, loading]);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const hasMinLength = newPassword.length >= 8;
  const hasUpperAndNumber = /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword);
  const hasSpecialChar = /[@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);
  const notSameAsLecturerCode =
    newPassword.length > 0 &&
    (!profile.manguoidung ||
      !newPassword.toLowerCase().includes(profile.manguoidung.toLowerCase())) &&
    (!profile.tennguoidung ||
      !newPassword.toLowerCase().includes(profile.tennguoidung.toLowerCase().replace(/\s+/g, '')));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        sdt: phone.trim() || null,
        url_anh: avatarUrl.trim() || null,
      };
      const res = await axiosClient.put('/lecturer/profile', payload);
      const updated = res?.data || res;
      if (updated?.manguoidung) {
        setProfile(updated);
        window.dispatchEvent(new CustomEvent('lecturer-profile-updated', { detail: updated }));
      }
      const savedPhone = updated?.sdt ?? (payload.sdt || '');
      const savedAvatarUrl = updated?.url_anh ?? (payload.url_anh || '');
      setPhone(savedPhone || '');
      setInitialPhone(savedPhone || '');
      setAvatarUrl(savedAvatarUrl || '');
      setInitialAvatarUrl(savedAvatarUrl || '');
      setAvatarImgError(false);
      showToast('Cập nhật thông tin liên hệ và ảnh đại diện thành công!');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể cập nhật thông tin cá nhân.', true);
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
        <p className="mt-3 text-sm font-semibold text-rose-800">Không thể tải hồ sơ giảng viên</p>
        <p className="mt-1 text-xs text-rose-700">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadKey((k) => k + 1);
          }}
          className="mt-4 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#116146] cursor-pointer"
        >
          Thử tải lại
        </button>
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
        <div className="flex items-center justify-between bg-[#167A59] px-6 py-2.5 text-[11px] font-semibold tracking-wider text-white uppercase">
          <span>THÔNG TIN GIẢNG VIÊN</span>
        </div>

        <div className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-slate-200 bg-gradient-to-br from-[#E5F4EC] to-[#CBE9D9]/40 text-2xl font-bold text-[#167A59] shadow-inner">
                {(avatarUrl.trim() || profile.url_anh) && !avatarImgError ? (
                  <img
                    src={avatarUrl.trim() || profile.url_anh}
                    alt={`Ảnh đại diện ${profile.tennguoidung}`}
                    onError={() => setAvatarImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.focus()}
                title="Nhập URL ảnh đại diện"
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#167A59] text-white shadow-sm hover:bg-[#116146] transition cursor-pointer"
              >
                <Camera size={13} />
              </button>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-[#0B3B2C]">{profile.tennguoidung}</h2>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-600">
                  Mã GV: {profile.manguoidung}
                </span>
              </div>

              <p className="text-xs text-slate-600">
                <strong>{profile.tenkhoa || 'Chưa cập nhật khoa'}</strong>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* BỐ CỤC 2 CỘT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* CỘT TRÁI: THÔNG TIN CÁ NHÂN & LIÊN HỆ */}
        <div
          id="profile-info"
          ref={infoSectionRef}
          className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-7 flex flex-col justify-between"
        >
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
                  <User size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0B3B2C]">Thông tin cá nhân</h3>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Họ và tên *</label>
                <div className="relative">
                  <input
                    type="text"
                    value={profile.tennguoidung}
                    disabled
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-8 text-xs font-medium text-slate-700 cursor-not-allowed"
                  />
                  <Lock size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Mã giảng viên *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={profile.manguoidung}
                    disabled
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-3.5 pr-8 text-xs font-medium text-slate-700 cursor-not-allowed"
                  />
                  <Lock size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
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
                Số điện thoại di động (Liên hệ)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={phone}
                  maxLength={15}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Nhập số điện thoại liên hệ..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs font-medium text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
                <Edit2 size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Ảnh đại diện (URL)
              </label>
              <div className="relative">
                <input
                  ref={avatarInputRef}
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => {
                    setAvatarUrl(e.target.value);
                    setAvatarImgError(false);
                  }}
                  placeholder="https://example.com/avatar.jpg"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs font-medium text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
                <Link2 size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
              {avatarUrl.trim() && avatarImgError ? (
                <p className="mt-1 text-[11px] font-medium text-amber-600">
                  Không tải được ảnh từ URL này, vui lòng kiểm tra lại đường dẫn ảnh.
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-slate-400">
                  Dán đường dẫn ảnh (https://...) để xem trước và lưu ảnh đại diện mới.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setPhone(initialPhone);
                  setAvatarUrl(initialAvatarUrl);
                  setAvatarImgError(false);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy thay đổi
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#116146] transition disabled:opacity-60 cursor-pointer"
              >
                <Save size={13} />
                <span>{savingProfile ? 'Đang lưu...' : 'Lưu cập nhật thông tin'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* CỘT PHẢI: BẢO MẬT & ĐỔI MẬT KHẨU */}
        <div
          id="change-password"
          ref={passwordSectionRef}
          className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs lg:col-span-5 flex flex-col justify-between"
        >
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0B3B2C]">Đổi mật khẩu</h3>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Mật khẩu hiện tại *
              </label>
              <div className="relative">
                <input
                  ref={currentPwInputRef}
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showCurrentPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Mật khẩu mới *
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Xác nhận mật khẩu mới *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-8 text-xs text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-2">
              <span className="block text-[11px] font-semibold text-slate-700">
                Quy định mật khẩu mạnh:
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-600 font-medium' : 'text-slate-500'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${hasMinLength ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  <span>Tối thiểu 8 ký tự</span>
                </div>
                <div className={`flex items-center gap-1.5 ${hasUpperAndNumber ? 'text-emerald-600 font-medium' : 'text-slate-500'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${hasUpperAndNumber ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  <span>Có chữ hoa và số</span>
                </div>
                <div className={`flex items-center gap-1.5 ${hasSpecialChar ? 'text-emerald-600 font-medium' : 'text-slate-500'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${hasSpecialChar ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  <span>Ký tự đặc biệt</span>
                </div>
                <div className={`flex items-center gap-1.5 ${notSameAsLecturerCode ? 'text-emerald-600 font-medium' : 'text-slate-500'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${notSameAsLecturerCode ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  <span>Không trùng mã GV / tên</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <Clock size={12} />
                Đổi mật khẩu được xác thực bởi hệ thống
              </span>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  showToast('Vui lòng liên hệ Quản trị viên qua email ktcn@tvu.edu.vn để được cấp lại mật khẩu.')
                }
                className="text-xs font-semibold text-slate-500 hover:text-[#167A59] transition cursor-pointer"
              >
                Quên mật khẩu?
              </button>
              <button
                type="submit"
                disabled={changingPassword}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#116146] transition disabled:opacity-60 cursor-pointer"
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
