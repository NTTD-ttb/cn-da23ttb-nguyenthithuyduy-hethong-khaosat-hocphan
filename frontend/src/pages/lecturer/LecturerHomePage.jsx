import { GraduationCap, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function LecturerHomePage() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5FBFA] p-6 text-[#253B3C]">
      <div className="w-full max-w-lg rounded-2xl border border-[#69C9BD]/60 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9F3EF] text-[#087F8C]">
          <GraduationCap size={28} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#253B3C]">
          Cổng Giảng viên
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Xin chào{' '}
          <strong className="text-[#087F8C]">
            {user?.tennguoidung || 'Giảng viên'}
          </strong>
          {user?.manguoidung ? ` (${user.manguoidung})` : ''}.
        </p>
        <p className="mt-3 rounded-xl bg-[#D9F3EF]/60 px-4 py-3 text-xs leading-relaxed text-[#253B3C]">
          Tài khoản giảng viên đã đăng nhập và phân quyền thành công trên cơ sở dữ liệu{' '}
          <strong>db_khaosathocphan</strong>. Các chức năng dành cho giảng viên đang được hoàn thiện.
        </p>
        <button
          type="button"
          onClick={logout}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#087F8C] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#16A6A1]"
        >
          <LogOut size={15} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}
