import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  BrainCircuit,
  Building2,
  CalendarRange,
  ChevronDown,
  ClipboardCheck,
  FileQuestion,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import axiosClient from '../api/axiosClient';
import logoImg from '../assets/images/logo_KTCN.png';

const navigationItems = [
  { label: 'Tổng quan', to: '/admin/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Khoa và Lớp', to: '/admin/faculties-classes', icon: Building2 },
  { label: 'Quản lý người dùng', to: '/admin/users', icon: Users },
  { label: 'Học kỳ & Học phần', to: '/admin/terms-courses', icon: CalendarRange },
  { label: 'Đăng ký học phần', to: '/admin/enrollment-import', icon: UploadCloud },
  { label: 'Bộ câu hỏi khảo sát', to: '/admin/question-banks', icon: FileQuestion },
  { label: 'Đợt khảo sát', to: '/admin/campaigns', icon: ClipboardCheck },
  { label: 'Kết quả & Phân tích AI', to: '/admin/nlp-analysis', icon: BrainCircuit },
  { label: 'Thông báo và Hỗ trợ', to: '/admin/support-requests', icon: LifeBuoy },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const fetchNotifications = () => {
    axiosClient
      .get('/admin/thongbao')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setNotifications(list.filter((n) => n.trangthai === 'hienthi'));
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentItem = navigationItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );
  const currentPageTitle = currentItem?.label ?? 'Quản trị hệ thống';

  return (
    <div className="min-h-screen bg-[#F4FAF6] text-[#0B3B2C]">
      {/* HEADER */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label={sidebarOpen ? 'Đóng menu' : 'Mở menu'}
            onClick={() => setSidebarOpen((open) => !open)}
            className="rounded-lg p-2 text-[#167A59] hover:bg-slate-100 lg:hidden"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <NavLink to="/admin/dashboard" className="flex shrink-0 items-center gap-2.5">
            <img src={logoImg} alt="Logo TVU" className="h-9 w-9 object-contain" />
          </NavLink>
          <div className="hidden min-w-0 border-l border-slate-200 pl-3 sm:block">
            <p className="truncate text-xs font-bold uppercase tracking-wide text-[#167A59]">
              Cổng quản trị hệ thống khảo sát
            </p>
            <p className="text-[11px] text-slate-500">
              Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p);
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
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 px-2">
                  <span className="text-sm font-bold text-[#0B3B2C]">Thông báo hệ thống</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/admin/support-requests');
                    }}
                    className="text-[11px] font-semibold text-[#167A59] hover:text-[#116146] hover:underline"
                  >
                    Quản lý
                  </button>
                </div>
                <div className="mt-2 max-h-72 overflow-y-auto space-y-1.5">
                  {notifications.slice(0, 6).map((n) => (
                    <div key={n.matb} className="rounded-xl p-2.5 hover:bg-[#CBE9D9]/45">
                      <p className="text-xs font-bold text-[#0B3B2C] line-clamp-1">{n.tieudetb}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{n.noidungtb}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">Chưa có thông báo.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50 transition cursor-pointer"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F4EC] text-xs font-bold text-[#167A59]">
                AD
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-bold text-[#0B3B2C]">
                  {user?.tennguoidung || 'Quản trị viên'}
                </span>
                <span className="block text-[10px] text-slate-500">
                  {user?.manguoidung || 'ADMIN'}
                </span>
              </span>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                <div className="border-b border-slate-100 p-2.5">
                  <p className="text-xs font-bold text-[#0B3B2C]">{user?.tennguoidung || 'Quản trị viên'}</p>
                  <p className="text-[11px] text-slate-500">Quyền: Quản trị viên</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut size={15} />
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* SIDEBAR (#167A59) */}
      <aside
        className={`fixed bottom-10 left-0 top-16 z-20 flex w-60 flex-col bg-[#167A59] text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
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
            <span>Quản trị</span>
            <span aria-hidden="true">›</span>
            <span className="font-medium text-[#167A59]">{currentPageTitle}</span>
          </div>
          <Outlet />
        </div>
      </main>

      {/* FOOTER */}
      <footer className="fixed inset-x-0 bottom-0 z-10 flex min-h-10 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2 text-[10px] text-slate-600 lg:pl-64">
        <span className="font-medium text-[#167A59]">
          © Hệ thống khảo sát học phần | Trường Kỹ thuật và Công nghệ - Đại học Trà Vinh
        </span>
        <div className="hidden items-center gap-3 sm:flex">
          <span className="inline-flex items-center gap-1">
            <BookOpen size={12} />
            Phân hệ Quản trị v2.0
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={12} />
            db_khaosathocphan
          </span>
        </div>
      </footer>
    </div>
  );
}
