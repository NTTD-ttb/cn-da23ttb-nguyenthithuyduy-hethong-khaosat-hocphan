import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit2,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Lock,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UploadCloud,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../contexts/AuthContext';

const ROLE_META = {
  sinhvien: { label: 'Sinh viên', badge: 'bg-[#E5F4EC] text-[#167A59] border-[#CBE9D9]/60' },
  giangvien: { label: 'Giảng viên', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  quantrivien: { label: 'Quản trị viên', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
};

const EMPTY_USER = {
  manguoidung: '',
  tennguoidung: '',
  email: '',
  matkhau: '123456',
  quyen: 'sinhvien',
  sdt: '',
  trangthai: 'hoatdong',
  malop: '',
  makhoa: '',
};

function getInitials(name, fallback = 'ND') {
  if (!name) return fallback;
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const fileInputRef = useRef(null);

  const [allUsers, setAllUsers] = useState([]);
  const [users, setUsers] = useState([]);
  const [khoas, setKhoas] = useState([]);
  const [lops, setLops] = useState([]);

  const [roleFilter, setRoleFilter] = useState('');
  const [khoaFilter, setKhoaFilter] = useState('');
  const [lopFilter, setLopFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [modal, setModal] = useState(null);
  const [resetModal, setResetModal] = useState(null); // { manguoidung, tennguoidung, new_password }
  const [saving, setSaving] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importReport, setImportReport] = useState(null);
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadLookups = async () => {
    try {
      const [k, l] = await Promise.all([axiosClient.get('/admin/khoa'), axiosClient.get('/admin/lop')]);
      setKhoas(Array.isArray(k) ? k : []);
      setLops(Array.isArray(l) ? l : []);
    } catch {
      // ignore
    }
  };

  const loadAllStats = async () => {
    try {
      const res = await axiosClient.get('/admin/users');
      setAllUsers(Array.isArray(res) ? res : []);
    } catch {
      // ignore
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (roleFilter) params.quyen = roleFilter;
      if (khoaFilter) params.makhoa = khoaFilter;
      if (lopFilter) params.malop = lopFilter;
      if (statusFilter) params.trangthai = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await axiosClient.get('/admin/users', { params });
      setUsers(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh sách người dùng.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLookups();
    loadAllStats();
  }, []);

  useEffect(() => {
    const t = setTimeout(loadUsers, search.trim() ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, khoaFilter, lopFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const sv = allUsers.filter((u) => u.quyen === 'sinhvien').length;
    const gv = allUsers.filter((u) => u.quyen === 'giangvien').length;
    const ad = allUsers.filter((u) => u.quyen === 'quantrivien').length;
    const locked = allUsers.filter((u) => u.trangthai === 'khoa').length;
    return { total: allUsers.length, sv, gv, ad, locked };
  }, [allUsers]);

  const filteredLopsForBar = useMemo(() => {
    if (!khoaFilter) return lops;
    return lops.filter((l) => l.makhoa === khoaFilter);
  }, [lops, khoaFilter]);

  const filteredLopsForModal = useMemo(() => {
    if (!modal?.data?.makhoa) return lops;
    return lops.filter((l) => l.makhoa === modal.data.makhoa);
  }, [lops, modal?.data?.makhoa]);

  const hasFilters = Boolean(roleFilter || khoaFilter || lopFilter || statusFilter || search.trim());

  const resetFilters = () => {
    setRoleFilter('');
    setKhoaFilter('');
    setLopFilter('');
    setStatusFilter('');
    setSearch('');
  };

  const refreshAll = async () => {
    await Promise.all([loadUsers(), loadAllStats()]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const d = modal.data;
      const malop = d.quyen === 'sinhvien' ? d.malop || null : null;
      const makhoa = d.quyen === 'quantrivien' ? null : d.makhoa || null;

      if (modal.mode === 'add') {
        await axiosClient.post('/admin/users', {
          manguoidung: d.manguoidung.trim(),
          tennguoidung: d.tennguoidung.trim(),
          email: d.email.trim(),
          matkhau: d.matkhau,
          quyen: d.quyen,
          sdt: d.sdt?.trim() || null,
          trangthai: d.trangthai,
          malop,
          makhoa,
        });
        showToast('Thêm người dùng thành công!');
      } else {
        await axiosClient.put(`/admin/users/${d.manguoidung}`, {
          tennguoidung: d.tennguoidung.trim(),
          email: d.email.trim(),
          quyen: d.quyen,
          sdt: d.sdt?.trim() || null,
          trangthai: d.trangthai,
          malop: malop ?? '',
          makhoa: makhoa ?? '',
        });
        showToast('Cập nhật người dùng thành công!');
      }
      setModal(null);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu người dùng.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (u) => {
    const nextStatus = u.trangthai === 'hoatdong' ? 'khoa' : 'hoatdong';
    const actionLabel = nextStatus === 'khoa' ? 'khóa' : 'mở khóa';
    if (!window.confirm(`Bạn chắc chắn muốn ${actionLabel} tài khoản ${u.manguoidung}?`)) return;
    try {
      await axiosClient.patch(`/admin/users/${u.manguoidung}/status`, { trangthai: nextStatus });
      showToast(`Đã ${actionLabel} tài khoản ${u.manguoidung}.`);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.detail || `Không thể ${actionLabel} tài khoản.`, true);
    }
  };

  const handleDelete = async (uid) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa tài khoản ${uid}?`)) return;
    try {
      await axiosClient.delete(`/admin/users/${uid}`);
      showToast(`Đã xóa tài khoản ${uid}.`);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa tài khoản.', true);
    }
  };

  const handleConfirmResetPw = async (e) => {
    e.preventDefault();
    if (!resetModal) return;
    if (!resetModal.new_password || resetModal.new_password.length < 6) {
      showToast('Mật khẩu mới phải có ít nhất 6 ký tự.', true);
      return;
    }
    setSaving(true);
    try {
      await axiosClient.patch(`/admin/users/${resetModal.manguoidung}/reset-password`, {
        new_password: resetModal.new_password,
      });
      showToast(`Đã đặt lại mật khẩu cho ${resetModal.manguoidung}.`);
      setResetModal(null);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi đặt lại mật khẩu.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await axiosClient.get('/admin/users/import-template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mau_import_nguoidung.xlsx';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      showToast('Không thể tải file mẫu.', true);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    try {
      const form = new FormData();
      form.append('file', importFile);
      const res = await axiosClient.post('/admin/users/import', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportReport(res);
      showToast(`Đã import ${res.imported_count}/${res.total_rows} người dùng.`);
      await refreshAll();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi import file.', true);
    } finally {
      setImporting(false);
    }
  };

  const handleRoleChangeInModal = (newRole) => {
    setModal((m) => {
      const prev = m.data;
      return {
        ...m,
        data: {
          ...prev,
          quyen: newRole,
          malop: newRole === 'sinhvien' ? prev.malop : '',
          makhoa: newRole === 'quantrivien' ? '' : prev.makhoa,
        },
      };
    });
  };

  const handleLopChangeInModal = (malop) => {
    const matched = lops.find((l) => l.malop === malop);
    setModal((m) => ({
      ...m,
      data: {
        ...m.data,
        malop,
        makhoa: matched ? matched.makhoa : m.data.makhoa,
      },
    }));
  };

  return (
    <div className="space-y-5 pb-8">
      {toast && (
        <div
          className={`fixed right-6 top-20 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            toast.isError ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#0B3B2C] sm:text-2xl">Quản lý Người dùng</h1>
          <p className="text-xs text-slate-500">
            Đồng bộ bảng <code>nguoidung</code> — hỗ trợ Sinh viên, Giảng viên, Quản trị viên và Import Excel/CSV.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setImportOpen(true);
              setImportReport(null);
              setImportFile(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-white px-4 py-2.5 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]/60 transition"
          >
            <UploadCloud size={15} /> Import Excel/CSV
          </button>
          <button
            type="button"
            onClick={() => setModal({ mode: 'add', data: { ...EMPTY_USER } })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#116146] transition shadow-2xs"
          >
            <Plus size={15} /> Thêm người dùng
          </button>
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng tài khoản</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <Users size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{stats.total}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Hiển thị {users.length} theo bộ lọc</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Sinh viên</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <GraduationCap size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#167A59]">{stats.sv}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Gắn lớp hành chính & khoa</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Giảng viên</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <UserCheck size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-sky-700">{stats.gv}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Phụ trách khoa & học phần</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Quản trị viên / Bị khóa</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <ShieldCheck size={16} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">
            {stats.ad} <span className="text-base font-medium text-slate-300">/</span>{' '}
            <span className={stats.locked > 0 ? 'text-rose-600' : 'text-slate-400'}>{stats.locked}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">{stats.ad} Admin · {stats.locked} tài khoản khóa</p>
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã người dùng, họ tên hoặc email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw size={14} /> Đặt lại lọc
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-[#0B3B2C] outline-none focus:border-[#167A59]"
          >
            <option value="">Tất cả vai trò</option>
            <option value="sinhvien">Sinh viên</option>
            <option value="giangvien">Giảng viên</option>
            <option value="quantrivien">Quản trị viên</option>
          </select>

          <select
            value={khoaFilter}
            onChange={(e) => {
              setKhoaFilter(e.target.value);
              setLopFilter('');
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-[#0B3B2C] outline-none focus:border-[#167A59]"
          >
            <option value="">Tất cả khoa</option>
            {khoas.map((k) => (
              <option key={k.makhoa} value={k.makhoa}>
                {k.tenkhoa} ({k.makhoa})
              </option>
            ))}
          </select>

          <select
            value={lopFilter}
            onChange={(e) => setLopFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-[#0B3B2C] outline-none focus:border-[#167A59]"
          >
            <option value="">Tất cả lớp</option>
            {filteredLopsForBar.map((l) => (
              <option key={l.malop} value={l.malop}>
                {l.malop} · {l.tenlop}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-[#0B3B2C] outline-none focus:border-[#167A59]"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="hoatdong">Hoạt động</option>
            <option value="khoa">Đã khóa</option>
          </select>
        </div>
      </div>

      {/* BẢNG DỮ LIỆU */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Người dùng</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Vai trò</th>
                <th className="px-4 py-3.5">Lớp / Khoa</th>
                <th className="px-4 py-3.5 text-center">Trạng thái</th>
                <th className="px-4 py-3.5">Ngày tạo</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    Đang tải danh sách người dùng...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    Không tìm thấy người dùng phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const role = ROLE_META[u.quyen] || {
                    label: u.quyen,
                    badge: 'bg-slate-100 text-slate-600 border-slate-200',
                  };
                  const isSelf = currentUser?.manguoidung === u.manguoidung;
                  return (
                    <tr key={u.manguoidung} className="hover:bg-[#F4FAF6] transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {u.url_anh ? (
                            <img
                              src={u.url_anh}
                              alt={u.tennguoidung}
                              className="h-9 w-9 shrink-0 rounded-full border border-[#CBE9D9]/60 object-cover"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F4EC] text-[11px] font-bold text-[#167A59]">
                              {getInitials(u.tennguoidung)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#0B3B2C]">{u.tennguoidung}</p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-mono font-semibold text-[#167A59]">{u.manguoidung}</span>
                              {u.sdt ? ` · ${u.sdt}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${role.badge}`}>
                          {role.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.quyen === 'quantrivien' ? (
                          <span className="text-slate-400">Toàn hệ thống</span>
                        ) : (
                          <div className="space-y-0.5">
                            {u.malop && (
                              <p className="font-semibold text-[#0B3B2C]" title={u.tenlop || u.malop}>
                                {u.malop}
                                {u.tenlop ? <span className="font-normal text-slate-400"> · {u.tenlop}</span> : ''}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-500">
                              {u.tenkhoa || u.makhoa || 'Chưa gán khoa'}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`font-semibold ${
                            u.trangthai === 'hoatdong' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          ● {u.trangthai === 'hoatdong' ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(u.ngaytao)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                mode: 'edit',
                                data: {
                                  manguoidung: u.manguoidung,
                                  tennguoidung: u.tennguoidung,
                                  email: u.email,
                                  matkhau: '',
                                  quyen: u.quyen,
                                  sdt: u.sdt || '',
                                  trangthai: u.trangthai,
                                  malop: u.malop || '',
                                  makhoa: u.makhoa || '',
                                },
                              })
                            }
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-[#E5F4EC] hover:text-[#167A59]"
                            title="Sửa thông tin"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf && u.trangthai === 'hoatdong'}
                            onClick={() => handleToggleStatus(u)}
                            className={`rounded-lg p-1.5 disabled:cursor-not-allowed disabled:opacity-35 ${
                              u.trangthai === 'hoatdong'
                                ? 'text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={u.trangthai === 'hoatdong' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                          >
                            {u.trangthai === 'hoatdong' ? <Lock size={14} /> : <Unlock size={14} />}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setResetModal({
                                manguoidung: u.manguoidung,
                                tennguoidung: u.tennguoidung,
                                new_password: '123456',
                              })
                            }
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
                            title="Đặt lại mật khẩu"
                          >
                            <KeyRound size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleDelete(u.manguoidung)}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                            title={isSelf ? 'Không thể tự xóa' : 'Xóa tài khoản'}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Hiển thị <strong>{users.length}</strong> / {allUsers.length} tài khoản
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            Mật khẩu được mã hóa bcrypt trong CSDL
          </span>
        </div>
      </div>

      {/* MODAL THÊM / SỬA */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0B3B2C]">
                  {modal.mode === 'add' ? 'Thêm người dùng mới' : `Cập nhật ${modal.data.manguoidung}`}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Các trường Khoa/Lớp tự điều chỉnh theo vai trò người dùng.
                </p>
              </div>
              <button type="button" onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mã người dùng *</label>
                <input
                  required
                  maxLength={20}
                  disabled={modal.mode === 'edit'}
                  placeholder="VD: 110123090, GV003"
                  value={modal.data.manguoidung}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, manguoidung: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Vai trò (quyen) *</label>
                <select
                  value={modal.data.quyen}
                  onChange={(e) => handleRoleChangeInModal(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  <option value="sinhvien">Sinh viên</option>
                  <option value="giangvien">Giảng viên</option>
                  <option value="quantrivien">Quản trị viên</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Họ và tên *</label>
                <input
                  required
                  maxLength={150}
                  value={modal.data.tennguoidung}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, tennguoidung: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                <input
                  required
                  type="email"
                  maxLength={150}
                  value={modal.data.email}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, email: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              {modal.mode === 'add' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mật khẩu *</label>
                  <input
                    required
                    minLength={6}
                    value={modal.data.matkhau}
                    onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, matkhau: e.target.value } }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Số điện thoại</label>
                <input
                  maxLength={15}
                  placeholder="09xxxxxxxx"
                  value={modal.data.sdt || ''}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, sdt: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              {modal.data.quyen !== 'quantrivien' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Khoa</label>
                  <select
                    value={modal.data.makhoa || ''}
                    onChange={(e) => {
                      const makhoa = e.target.value;
                      setModal((m) => {
                        const keepLop =
                          !makhoa || lops.some((l) => l.malop === m.data.malop && l.makhoa === makhoa);
                        return {
                          ...m,
                          data: {
                            ...m.data,
                            makhoa,
                            malop: keepLop ? m.data.malop : '',
                          },
                        };
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value="">-- Không chọn --</option>
                    {khoas.map((k) => (
                      <option key={k.makhoa} value={k.makhoa}>
                        {k.tenkhoa}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {modal.data.quyen === 'sinhvien' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Lớp hành chính</label>
                  <select
                    value={modal.data.malop || ''}
                    onChange={(e) => handleLopChangeInModal(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value="">-- Không chọn --</option>
                    {filteredLopsForModal.map((l) => (
                      <option key={l.malop} value={l.malop}>
                        {l.malop} · {l.tenlop}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
                <select
                  value={modal.data.trangthai}
                  onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, trangthai: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="hoatdong">Hoạt động</option>
                  <option value="khoa">Đã khóa</option>
                </select>
              </div>
            </div>

            {modal.data.quyen === 'quantrivien' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] text-amber-800">
                Tài khoản Quản trị viên không gắn với Khoa hoặc Lớp cụ thể (lưu <code>NULL</code> trong CSDL).
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : modal.mode === 'add' ? 'Tạo tài khoản' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ĐẶT LẠI MẬT KHẨU */}
      {resetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={handleConfirmResetPw}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B3B2C]">Đặt lại mật khẩu</h3>
              <button type="button" onClick={() => setResetModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Cấp mật khẩu mới cho tài khoản{' '}
              <strong className="text-[#0B3B2C]">
                {resetModal.tennguoidung} ({resetModal.manguoidung})
              </strong>
              .
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
              <input
                required
                minLength={6}
                value={resetModal.new_password}
                onChange={(e) => setResetModal((m) => ({ ...m, new_password: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setResetModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
              >
                {saving ? 'Đang xử lý...' : 'Xác nhận đặt lại'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL IMPORT EXCEL / CSV */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0B3B2C]">Import người dùng từ Excel / CSV</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Cột hỗ trợ: <code>manguoidung, tennguoidung, email, matkhau, quyen, sdt, malop, makhoa</code>.
                  Bỏ trống <code>matkhau</code> sẽ mặc định <code>123456</code>.
                </p>
              </div>
              <button type="button" onClick={() => setImportOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBE9D9]/60 bg-[#F4FAF6] p-3.5">
              <span className="text-xs text-[#0B3B2C]">Tải tệp Excel mẫu để nhập đúng tên cột quy định.</span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-white px-3.5 py-2 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]"
              >
                <Download size={14} /> Tải file mẫu (.xlsx)
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  setImportFile(e.target.files?.[0] || null);
                  setImportReport(null);
                }}
              />

              {!importFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) {
                      setImportFile(f);
                      setImportReport(null);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                    dragOver
                      ? 'border-[#167A59] bg-[#E5F4EC]/50'
                      : 'border-[#CBE9D9] bg-[#F4FAF6] hover:bg-[#E5F4EC]/40'
                  }`}
                >
                  <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F4EC] text-[#167A59]">
                    <UploadCloud size={22} />
                  </span>
                  <p className="text-xs font-bold text-[#0B3B2C]">
                    Kéo thả tệp Excel/CSV vào đây hoặc nhấn để chọn tệp
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">Hỗ trợ định dạng .xlsx, .xls, .csv</p>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#CBE9D9] bg-[#F4FAF6] p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <FileSpreadsheet size={20} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0B3B2C]">{importFile.name}</p>
                      <p className="text-[11px] text-slate-500">{(importFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImportFile(null);
                      setImportReport(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Đổi tệp
                  </button>
                </div>
              )}

              {importReport && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                      <p className="text-[11px] font-semibold text-slate-500">Tổng dòng</p>
                      <p className="text-xl font-extrabold text-[#0B3B2C]">{importReport.total_rows}</p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                      <p className="text-[11px] font-semibold text-emerald-700">Thành công</p>
                      <p className="text-xl font-extrabold text-emerald-600">{importReport.imported_count}</p>
                    </div>
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center">
                      <p className="text-[11px] font-semibold text-rose-700">Lỗi / Trùng</p>
                      <p className="text-xl font-extrabold text-rose-600">{importReport.errors?.length || 0}</p>
                    </div>
                  </div>

                  {importReport.errors?.length > 0 && (
                    <div className="max-h-48 overflow-auto rounded-xl border border-rose-200 bg-white">
                      <table className="w-full text-left text-[11px]">
                        <thead className="sticky top-0 bg-rose-50 font-bold text-rose-800">
                          <tr>
                            <th className="px-3 py-2 w-16">Dòng</th>
                            <th className="px-3 py-2">Chi tiết lỗi / Lý do bỏ qua</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rose-100">
                          {importReport.errors.map((err, i) => (
                            <tr key={i}>
                              <td className="px-3 py-2 font-mono font-bold text-rose-700">{err.row}</td>
                              <td className="px-3 py-2 text-slate-700">{err.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={!importFile || importing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
                >
                  <UploadCloud size={14} /> {importing ? 'Đang xử lý...' : 'Bắt đầu Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
