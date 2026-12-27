import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Server,
} from 'lucide-react';
import logoImg from '../../assets/images/logo_KTCN.png';

const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    const res = await login(email, password, 'quantrivien');
    setIsSubmitting(false);

    if (res.success) {
      navigate('/admin/dashboard');
    } else if (res.wrongRole) {
      setError('Tài khoản của bạn không có quyền Quản trị viên!');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F4FAF6] text-[#0B3B2C]">
      {/* HEADER */}
      <header className="w-full bg-white border-b border-slate-200/80 py-3.5 px-6 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full border border-slate-200 p-0.5 flex items-center justify-center bg-white shrink-0">
            <img src={logoImg} alt="TVU Logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-bold text-[#167A59] tracking-wide">
              CỔNG QUẢN TRỊ HỆ THỐNG KHẢO SÁT
            </h1>
            <p className="text-[11px] text-slate-500">Trường Kỹ thuật và Công nghệ - ĐH Trà Vinh</p>
          </div>
        </div>

        <Link
          to="/login"
          className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#167A59] transition"
        >
          <ArrowLeft size={14} />
          <span>Về trang sinh viên</span>
        </Link>
      </header>

      {/* CARD ĐĂNG NHẬP ADMIN */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-2xl p-8 shadow-xl shadow-slate-200/60">
          <div className="text-center mb-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5F4EC] text-[#167A59] mb-3">
              <Server size={28} />
            </div>
            <h2 className="text-xl font-bold text-[#0B3B2C] tracking-tight">
              Quản Trị Viên Đăng Nhập
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Khu vực dành riêng cho Ban quản lý & Cán bộ khảo sát
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-center gap-2.5 rounded-xl bg-rose-50 p-3 text-xs text-rose-600 border border-rose-200">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email hoặc Mã quản trị viên
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Mail size={16} />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@tvu.edu.vn hoặc ADMIN01"
                  className="w-full rounded-xl bg-slate-50/60 border border-slate-200 py-2.5 pl-10 pr-4 text-xs text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mật khẩu quản trị
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Lock size={16} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-50/60 border border-slate-200 py-2.5 pl-10 pr-10 text-xs text-[#0B3B2C] outline-none transition focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#167A59] hover:bg-[#116146] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#167A59]/20 transition active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <LogIn size={16} />
              <span>{isSubmitting ? 'Đang xác thực...' : 'Đăng nhập Quản Trị'}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <ShieldCheck size={13} className="text-[#167A59]" />
              <span>Phân hệ Quản trị viên • Bảo mật JWT</span>
            </p>
          </div>
        </div>
      </main>

      <footer className="w-full bg-white py-3 px-6 text-center text-[11px] text-slate-500 border-t border-slate-200/80">
        © Hệ thống khảo sát học phần | Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
      </footer>
    </div>
  );
};

export default AdminLoginPage;
