import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import logoImg from '../../assets/images/logo_KTCN.png';

const LecturerLoginPage = () => {
  const [identifier, setIdentifier] = useState('');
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

    const res = await login(identifier, password, 'giangvien');
    setIsSubmitting(false);

    if (res.success) {
      navigate('/lecturer/home');
    } else if (res.wrongRole) {
      setError('Tài khoản của bạn không có quyền Giảng viên!');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F4F8FB] text-slate-800">
      {/* HEADER */}
      <header className="w-full bg-white border-b border-slate-200/80 py-3.5 px-4 sm:px-8 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full border border-slate-200 p-0.5 flex items-center justify-center bg-white shrink-0 overflow-hidden">
            <img
              src={logoImg}
              alt="Logo Trường Kỹ thuật và Công nghệ - TVU"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-bold text-[#0F3D5E] tracking-tight leading-snug">
              CỔNG GIẢNG VIÊN – HỆ THỐNG KHẢO SÁT HỌC PHẦN
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
            </p>
          </div>
        </div>

        <Link
          to="/login"
          className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#0F3D5E] font-medium transition"
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">Về trang sinh viên</span>
        </Link>
      </header>

      {/* MAIN */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="w-full max-w-4xl bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* CỘT TRÁI: GIỚI THIỆU HỌC THUẬT */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#0F3D5E] via-[#145374] to-[#087F8C] p-8 text-white flex flex-col justify-between">
            <div className="space-y-5">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                <BookOpenCheck size={24} className="text-white" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
                  Dành cho Giảng viên
                </p>
                <h2 className="mt-1.5 text-2xl font-bold leading-snug">
                  Theo dõi phản hồi & cải tiến chất lượng giảng dạy
                </h2>
                <p className="mt-3 text-xs leading-relaxed text-white/85">
                  Xem tổng hợp điểm đánh giá định lượng, phân bố cảm xúc và chủ đề phản ánh của sinh viên cho các học phần phụ trách.
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-3 border-t border-white/15 pt-5 text-xs text-white/90">
              <div className="flex items-start gap-2.5">
                <BarChart3 size={16} className="mt-0.5 shrink-0 text-cyan-200" />
                <span>Thống kê chi tiết theo từng học phần và học kỳ.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-cyan-200" />
                <span>Dữ liệu khảo sát được ẩn danh 100% nhằm đảm bảo tính khách quan.</span>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: FORM ĐĂNG NHẬP */}
          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[#0F3D5E] tracking-tight">
                Đăng nhập Giảng viên
              </h2>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Sử dụng email giảng viên hoặc mã giảng viên do nhà trường cấp để truy cập hệ thống.
              </p>

              {error && (
                <div className="mt-5 flex items-center gap-2.5 rounded-xl bg-red-50 p-3 text-xs text-red-600 border border-red-100">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email giảng viên hoặc Mã giảng viên
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <User size={16} />
                    </div>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="VD: nnlam@tvu.edu.vn hoặc GV001"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-xs text-slate-800 outline-none transition focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/20"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        alert('Vui lòng liên hệ Quản trị viên qua email ktcn@tvu.edu.vn để được cấp lại mật khẩu.')
                      }
                      className="text-[11px] text-slate-500 hover:text-[#0F3D5E] transition cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <Lock size={16} />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-10 text-xs text-slate-800 outline-none transition focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#0F3D5E] hover:bg-[#145374] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#0F3D5E]/20 transition active:scale-[0.99] disabled:opacity-70 cursor-pointer"
                >
                  <LogIn size={16} />
                  <span>{isSubmitting ? 'Đang xác thực...' : 'Đăng nhập Giảng viên'}</span>
                </button>
              </form>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Phân hệ Giảng viên • v2.0</span>
              <span className="flex items-center gap-1">
                <ShieldCheck size={13} />
                Bảo mật JWT
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="w-full bg-white border-t border-slate-200/80 py-3.5 px-4 sm:px-8 text-[11px] text-slate-500 flex flex-col md:flex-row items-center justify-between gap-2.5">
        <div>
          © Hệ thống khảo sát học phần | Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <span className="flex items-center gap-1">
            <Mail size={13} className="text-slate-400" /> Hỗ trợ kỹ thuật: ktcn@tvu.edu.vn
          </span>
          <span className="flex items-center gap-1">
            <Phone size={13} className="text-slate-400" /> (0299) 9999 248
          </span>
        </div>
      </footer>
    </div>
  );
};

export default LecturerLoginPage;
