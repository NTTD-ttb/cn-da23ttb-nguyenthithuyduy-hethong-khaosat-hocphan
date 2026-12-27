import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Edit2,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function FacultyClassPage() {
  const [tab, setTab] = useState('khoa'); // 'khoa' | 'lop'
  const [khoas, setKhoas] = useState([]);
  const [lops, setLops] = useState([]);
  const [search, setSearch] = useState('');
  const [filterKhoa, setFilterKhoa] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [khoaModal, setKhoaModal] = useState(null); // null | { mode: 'add'|'edit', data }
  const [lopModal, setLopModal] = useState(null);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [kRes, lRes] = await Promise.all([
        axiosClient.get('/admin/khoa'),
        axiosClient.get('/admin/lop'),
      ]);
      setKhoas(Array.isArray(kRes) ? kRes : kRes?.data || []);
      setLops(Array.isArray(lRes) ? lRes : lRes?.data || []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải dữ liệu.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredKhoas = khoas.filter((k) => {
    const q = search.trim().toLowerCase();
    return !q || k.makhoa.toLowerCase().includes(q) || k.tenkhoa.toLowerCase().includes(q);
  });

  const filteredLops = lops.filter((l) => {
    if (filterKhoa && l.makhoa !== filterKhoa) return false;
    const q = search.trim().toLowerCase();
    return !q || l.malop.toLowerCase().includes(q) || l.tenlop.toLowerCase().includes(q);
  });

  const handleSaveKhoa = async (e) => {
    e.preventDefault();
    try {
      if (khoaModal.mode === 'add') {
        await axiosClient.post('/admin/khoa', khoaModal.data);
        showToast('Thêm khoa thành công!');
      } else {
        await axiosClient.put(`/admin/khoa/${khoaModal.data.makhoa}`, {
          tenkhoa: khoaModal.data.tenkhoa,
          trangthai: khoaModal.data.trangthai,
        });
        showToast('Cập nhật khoa thành công!');
      }
      setKhoaModal(null);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu khoa.', true);
    }
  };

  const handleDeleteKhoa = async (makhoa) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa khoa ${makhoa}?`)) return;
    try {
      await axiosClient.delete(`/admin/khoa/${makhoa}`);
      showToast(`Đã xóa khoa ${makhoa}.`);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa khoa.', true);
    }
  };

  const handleSaveLop = async (e) => {
    e.preventDefault();
    try {
      if (lopModal.mode === 'add') {
        await axiosClient.post('/admin/lop', lopModal.data);
        showToast('Thêm lớp thành công!');
      } else {
        await axiosClient.put(`/admin/lop/${lopModal.data.malop}`, {
          tenlop: lopModal.data.tenlop,
          makhoa: lopModal.data.makhoa,
          trangthailop: lopModal.data.trangthailop,
        });
        showToast('Cập nhật lớp thành công!');
      }
      setLopModal(null);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu lớp.', true);
    }
  };

  const handleDeleteLop = async (malop) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa lớp ${malop}?`)) return;
    try {
      await axiosClient.delete(`/admin/lop/${malop}`);
      showToast(`Đã xóa lớp ${malop}.`);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa lớp.', true);
    }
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#253B3C] sm:text-2xl">Quản lý Khoa và Lớp</h1>
          <p className="text-xs text-slate-500">Thêm, sửa, xóa danh mục khoa và lớp hành chính.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            tab === 'khoa'
              ? setKhoaModal({ mode: 'add', data: { makhoa: '', tenkhoa: '', trangthai: 'hoatdong' } })
              : setLopModal({
                  mode: 'add',
                  data: { malop: '', tenlop: '', makhoa: khoas[0]?.makhoa || '', trangthailop: 'hoatdong' },
                })
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#087F8C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#16A6A1]"
        >
          <Plus size={15} />
          <span>{tab === 'khoa' ? 'Thêm khoa mới' : 'Thêm lớp mới'}</span>
        </button>
      </div>

      {/* TABS + SEARCH */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold w-fit">
          <button
            type="button"
            onClick={() => setTab('khoa')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition ${
              tab === 'khoa' ? 'bg-[#087F8C] text-white shadow-xs' : 'text-slate-600 hover:text-[#253B3C]'
            }`}
          >
            <Building2 size={14} /> Khoa ({khoas.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('lop')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition ${
              tab === 'lop' ? 'bg-[#087F8C] text-white shadow-xs' : 'text-slate-600 hover:text-[#253B3C]'
            }`}
          >
            <Users size={14} /> Lớp ({lops.length})
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {tab === 'lop' && (
            <select
              value={filterKhoa}
              onChange={(e) => setFilterKhoa(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-[#087F8C]"
            >
              <option value="">Tất cả khoa</option>
              {khoas.map((k) => (
                <option key={k.makhoa} value={k.makhoa}>
                  {k.tenkhoa}
                </option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hoặc tên..."
              className="w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30"
            />
          </div>
        </div>
      </div>

      {/* BẢNG DỮ LIỆU */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          {tab === 'khoa' ? (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mã khoa</th>
                  <th className="px-5 py-3.5">Tên khoa</th>
                  <th className="px-5 py-3.5 text-center">Lớp / GV / SV</th>
                  <th className="px-5 py-3.5 text-center">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!loading &&
                  filteredKhoas.map((k) => (
                    <tr key={k.makhoa} className="hover:bg-[#F5FBFA]">
                      <td className="px-5 py-3.5 font-mono font-bold text-[#087F8C]">{k.makhoa}</td>
                      <td className="px-5 py-3.5 font-semibold text-[#253B3C]">{k.tenkhoa}</td>
                      <td className="px-5 py-3.5 text-center text-slate-600">
                        {k.solop} lớp · {k.sogiangvien} GV · {k.sosinhvien} SV
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`font-semibold ${k.trangthai === 'hoatdong' ? 'text-emerald-700' : 'text-slate-500'}`}>
                          ● {k.trangthai === 'hoatdong' ? 'Hoạt động' : 'Ngưng'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setKhoaModal({ mode: 'edit', data: { ...k } })}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-[#D9F3EF] hover:text-[#087F8C]"
                          title="Sửa"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKhoa(k.makhoa)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mã lớp</th>
                  <th className="px-5 py-3.5">Tên lớp</th>
                  <th className="px-5 py-3.5">Khoa</th>
                  <th className="px-5 py-3.5 text-center">Sĩ số SV</th>
                  <th className="px-5 py-3.5 text-center">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!loading &&
                  filteredLops.map((l) => (
                    <tr key={l.malop} className="hover:bg-[#F5FBFA]">
                      <td className="px-5 py-3.5 font-mono font-bold text-[#087F8C]">{l.malop}</td>
                      <td className="px-5 py-3.5 font-semibold text-[#253B3C]">{l.tenlop}</td>
                      <td className="px-5 py-3.5 text-slate-600">{l.tenkhoa || l.makhoa}</td>
                      <td className="px-5 py-3.5 text-center font-bold text-[#253B3C]">{l.sosinhvien}</td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`font-semibold ${l.trangthailop === 'hoatdong' ? 'text-emerald-700' : 'text-slate-500'}`}>
                          ● {l.trangthailop === 'hoatdong' ? 'Hoạt động' : 'Ngưng'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setLopModal({ mode: 'edit', data: { ...l } })}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-[#D9F3EF] hover:text-[#087F8C]"
                          title="Sửa"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLop(l.malop)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* MODAL KHOA */}
      {khoaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveKhoa} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#253B3C]">
                {khoaModal.mode === 'add' ? 'Thêm khoa mới' : 'Cập nhật khoa'}
              </h3>
              <button type="button" onClick={() => setKhoaModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mã khoa *</label>
              <input
                required
                disabled={khoaModal.mode === 'edit'}
                value={khoaModal.data.makhoa}
                onChange={(e) => setKhoaModal((m) => ({ ...m, data: { ...m.data, makhoa: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tên khoa *</label>
              <input
                required
                value={khoaModal.data.tenkhoa}
                onChange={(e) => setKhoaModal((m) => ({ ...m, data: { ...m.data, tenkhoa: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
              <select
                value={khoaModal.data.trangthai}
                onChange={(e) => setKhoaModal((m) => ({ ...m, data: { ...m.data, trangthai: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="hoatdong">Hoạt động</option>
                <option value="ngung">Ngưng hoạt động</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setKhoaModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-bold text-white hover:bg-[#16A6A1]">
                Lưu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL LỚP */}
      {lopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveLop} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#253B3C]">
                {lopModal.mode === 'add' ? 'Thêm lớp mới' : 'Cập nhật lớp'}
              </h3>
              <button type="button" onClick={() => setLopModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mã lớp *</label>
              <input
                required
                disabled={lopModal.mode === 'edit'}
                value={lopModal.data.malop}
                onChange={(e) => setLopModal((m) => ({ ...m, data: { ...m.data, malop: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tên lớp *</label>
              <input
                required
                value={lopModal.data.tenlop}
                onChange={(e) => setLopModal((m) => ({ ...m, data: { ...m.data, tenlop: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Khoa *</label>
              <select
                required
                value={lopModal.data.makhoa}
                onChange={(e) => setLopModal((m) => ({ ...m, data: { ...m.data, makhoa: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">-- Chọn khoa --</option>
                {khoas.map((k) => (
                  <option key={k.makhoa} value={k.makhoa}>
                    {k.tenkhoa} ({k.makhoa})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Trạng thái</label>
              <select
                value={lopModal.data.trangthailop}
                onChange={(e) => setLopModal((m) => ({ ...m, data: { ...m.data, trangthailop: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="hoatdong">Hoạt động</option>
                <option value="ngung">Ngưng hoạt động</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLopModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-bold text-white hover:bg-[#16A6A1]">
                Lưu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
