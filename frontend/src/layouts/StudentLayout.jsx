import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ClipboardList,
  FileText,
  History,
  Home,
  Key,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  X,
  Clock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import axiosClient from '../api/axiosClient';
import logoImg from '../assets/images/logo_KTCN.png';

const navigationItems = [
  { label: 'Trang chủ', to: '/student/home', icon: Home, end: true },
  { label: 'Danh sách khảo sát', to: '/student/surveys', icon: ClipboardList },
  { label: 'Lịch sử khảo sát', to: '/student/stats', icon: History },
  { label: 'Gửi hỗ trợ', to: '/student/support', icon: FileText },
  { label: 'Cài đặt tài khoản', to: '/student/profile', icon: Settings },
];

const StudentLayout = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [studentInfo, setStudentInfo] = useState({
    tennguoidung: 'Sinh viên',
    manguoidung: '',
    email: '',
    url_anh: '',
  });
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const loadProfile = () => {
      axiosClient
        .get('/student/profile')
        .then((res) => {
          const data = res?.data !== undefined ? res.data : res;
          if (data && (data.tennguoidung || data.manguoidung)) {
            setStudentInfo(data);
          }
        })
        .catch((err) => {
          console.error('Chưa tải được hồ sơ sinh viên từ backend:', err);
        });
    };

    loadProfile();

    const handleProfileUpdated = (e) => {
      if (e?.detail && (e.detail.tennguoidung || e.detail.manguoidung)) {
        setStudentInfo(e.detail);
      } else {
        loadProfile();
      }
    };

    window.addEventListener('student-profile-updated', handleProfileUpdated);
    return () => window.removeEventListener('student-profile-updated', handleProfileUpdated);
  }, []);

  const fetchNotifications = () => {
    setLoadingNotifs(true);
    axiosClient
      .get('/student/notifications')
      .then((res) => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
          ? res.data
          : [];
        setNotifications(list);
      })
      .catch((err) => {
        console.error('Chưa tải được thông báo từ backend:', err);
      })
      .finally(() => {
        setLoadingNotifs(false);
      });
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = (name) => {
    if (!name || name === 'Sinh viên') return 'SV';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  const currentPage =
    navigationItems.find((item) =>
      item.end
        ? location.pathname === item.to
        : location.pathname.startsWith(item.to)
    )?.label ?? 'Hệ thống khảo sát sinh viên';

  return (
    <div className="min-h-screen bg-[#F4FAF6] text-[#0B3B2C]">
      {/* HEADER TRÊN CÙNG */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label={sidebarOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
            className="rounded-md p-2 text-[#167A59] hover:bg-slate-100 lg:hidden"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <NavLink to="/student/home" className="flex shrink-0 items-center gap-2">
            <img src={logoImg} alt="Logo Trường Đại học Trà Vinh" className="h-9 w-9 object-contain" />
          </NavLink>
          <div className="hidden min-w-0 border-l border-slate-200 pl-3 sm:block">
            <p className="truncate text-xs font-bold uppercase tracking-wide text-[#167A59]">
              Hệ thống khảo sát sinh viên
            </p>
            <p className="text-[11px] text-slate-500">
              Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* 1. CHUÔNG THÔNG BÁO */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              aria-label="Thông báo"
              title="Thông báo"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className={`relative rounded-lg p-2 transition ${
                notifOpen
                  ? 'bg-[#E5F4EC] text-[#167A59]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#167A59]'
              }`}
            >
              <Bell size={19} />
              {notifications.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#167A59] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 px-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#0B3B2C]">Thông báo</span>
                    <span className="text-[11px] font-bold text-[#167A59]">
                      {notifications.length} thông báo
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={fetchNotifications}
                    className="text-[11px] text-[#167A59] hover:text-[#116146] hover:underline font-medium"
                  >
                    Làm mới
                  </button>
                </div>

                <div className="mt-2 max-h-80 overflow-y-auto space-y-1.5 divide-y divide-slate-50">
                  {loadingNotifs ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Đang tải thông báo...
                    </div>
                  ) : notifications.length > 0 ? (
                    notifications.map((n) => {
                      const createdAtStr = n.thoidiemtb
                        ? new Date(n.thoidiemtb).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Vừa xong';

                      return (
                        <div
                          key={n.matb}
                          className="rounded-xl p-2.5 transition hover:bg-[#CBE9D9]/45"
                        >
                          <p className="text-xs font-bold text-[#0B3B2C] leading-snug">
                            {n.tieudetb}
                          </p>
                          {n.noidungtb && (
                            <p className="mt-1 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                              {n.noidungtb}
                            </p>
                          )}
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
                            <Clock size={11} />
                            <span>{createdAtStr}</span>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Hiện tại bạn không có thông báo nào.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. MENU TÀI KHOẢN SINH VIÊN */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl p-1.5 text-left transition hover:bg-slate-50 cursor-pointer"
            >
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#E5F4EC] text-xs font-bold text-[#167A59]">
                {studentInfo.url_anh ? (
                  <img
                    src={studentInfo.url_anh}
                    alt={studentInfo.tennguoidung}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(studentInfo.tennguoidung)
                )}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-bold text-[#0B3B2C]">
                  {studentInfo.tennguoidung || 'Sinh viên'}
                </span>
                <span className="block text-[10px] text-slate-500">
                  {studentInfo.manguoidung
                    ? `MSSV: ${studentInfo.manguoidung}`
                    : 'Tài khoản sinh viên'}
                </span>
              </span>
              <ChevronDown
                size={14}
                className={`hidden text-slate-400 transition-transform duration-200 sm:block ${
                  profileOpen ? 'rotate-180 text-[#167A59]' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                <div className="border-b border-slate-100 p-3">
                  <p className="text-xs font-bold text-[#0B3B2C] leading-tight">
                    {studentInfo.tennguoidung}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {studentInfo.email ||
                      (studentInfo.manguoidung
                        ? `MSSV: ${studentInfo.manguoidung}`
                        : 'Sinh viên TVU')}
                  </p>
                </div>

                <div className="py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/student/profile', {
                        state: { section: 'info', triggerAt: Date.now() },
                      });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50 hover:text-[#167A59] transition font-medium cursor-pointer"
                  >
                    <User size={15} className="text-slate-400" />
                    <span>Thông tin cá nhân</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/student/profile', {
                        state: { section: 'password', triggerAt: Date.now() },
                      });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50 hover:text-[#167A59] transition font-medium cursor-pointer"
                  >
                    <Key size={15} className="text-slate-400" />
                    <span>Đổi mật khẩu</span>
                  </button>
                </div>

                <div className="border-t border-slate-100 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-rose-600 hover:bg-rose-50 transition font-medium text-xs"
                  >
                    <LogOut size={15} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* SIDEBAR BÊN TRÁI (#167A59) */}
      <aside
        className={`fixed bottom-10 left-0 top-16 z-20 flex w-60 flex-col bg-[#167A59] text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav aria-label="Điều hướng sinh viên" className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
          {navigationItems.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md border-l-2 px-3 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'border-[#CBE9D9] bg-[#E5F4EC] text-[#0B3B2C] font-bold shadow-2xs'
                    : 'border-transparent text-white/95 hover:bg-[#116146] hover:text-white'
                }`
              }
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-3 border-t border-white/20 px-5 py-3.5 text-xs font-medium text-white/90 transition hover:bg-[#116146] hover:text-white"
        >
          <LogOut size={16} />
          Đăng xuất
        </button>
      </aside>

      {/* NỘI DUNG CHÍNH */}
      <main className="min-h-[calc(100vh-6.5rem)] pt-16 pb-10 lg:ml-60">
        <div className="mx-auto w-full max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center gap-2 text-[11px] text-slate-500">
            <span>Trang chủ</span>
            <span aria-hidden="true">›</span>
            <span className="font-medium text-[#167A59]">{currentPage}</span>
          </div>
          <Outlet />
        </div>
      </main>

      {/* FOOTER */}
      <footer className="fixed inset-x-0 bottom-0 z-10 flex min-h-10 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2 text-[10px] text-slate-600 lg:pl-64">
        <span className="font-medium text-[#167A59]">
          © Hệ thống khảo sát sinh viên | Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
        </span>
        <div className="hidden items-center gap-3 sm:flex">
          <span>Hỗ trợ kỹ thuật: ktcn@tvu.edu.vn</span>
          <span aria-hidden="true">•</span>
          <span>(0299) 9999 248</span>
          <span aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={12} />
            Chính sách bảo mật
          </span>
        </div>
      </footer>
    </div>
  );
};

export default StudentLayout;
