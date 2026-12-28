import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Download,
  Edit2,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const LOAI_HK_LABELS = {
  HK1: 'Học kỳ I',
  HK2: 'Học kỳ II',
  HK_He: 'Học kỳ Hè',
};

const EMPTY_TERM = {
  mahocky: '',
  tenhocky: '',
  namhoc: '2026-2027',
  loaihk: 'HK1',
  ngaybatdau: '',
  ngayketthuc: '',
};

const EMPTY_COURSE = {
  mahocphan: '',
  tenhocphan: '',
  mota: '',
  makhoa: '',
  mahocky: '',
  magiangvien: '',
};

function formatDate(d) {
  if (!d) return '—';
  const [y, m, day] = String(d).slice(0, 10).split('-');
  return y && m && day ? `${day}/${m}/${y}` : String(d);
}

export default function TermCoursePage() {
  const [tab, setTab] = useState('hocky'); // 'hocky' | 'hocphan'
  const [terms, setTerms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [khoas, setKhoas] = useState([]);
  const [lecturers, setLecturers] = useState([]);

  const [filterTerm, setFilterTerm] = useState('');
  const [filterKhoa, setFilterKhoa] = useState('');
  const [filterGv, setFilterGv] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [termModal, setTermModal] = useState(null);
  const [courseModal, setCourseModal] = useState(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importTerm, setImportTerm] = useState('');
  const [importFile, setImportFile] = useState(null);
  const [importReport, setImportReport] = useState(null);
  const [importing, setImporting] = useState(false);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadLookups = async () => {
    try {
      const [hkRes, kRes, gvRes] = await Promise.all([
        axiosClient.get('/admin/hocky'),
        axiosClient.get('/admin/khoa'),
        axiosClient.get('/admin/users', { params: { quyen: 'giangvien' } }),
      ]);
      const hkList = Array.isArray(hkRes) ? hkRes : [];
      setTerms(hkList);
      setKhoas(Array.isArray(kRes) ? kRes : []);
      setLecturers(Array.isArray(gvRes) ? gvRes : []);
      if (!importTerm && hkList.length > 0) setImportTerm(hkList[0].mahocky);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh mục.', true);
    }
  };

  const loadCourses = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterTerm) params.mahocky = filterTerm;
      if (filterKhoa) params.makhoa = filterKhoa;
      if (filterGv) params.magiangvien = filterGv;
      if (search.trim()) params.search = search.trim();
      const res = await axiosClient.get('/admin/hocphan', { params });
      setCourses(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh sách học phần.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLookups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(loadCourses, search.trim() ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterTerm, filterKhoa, filterGv, search]);

  const filteredTerms = terms.filter((t) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      t.mahocky.toLowerCase().includes(q) ||
      t.tenhocky.toLowerCase().includes(q) ||
      t.namhoc.toLowerCase().includes(q)
    );
  });

  // --- HỌC KỲ CRUD ---
  const handleSaveTerm = async (e) => {
    e.preventDefault();
    try {
      const { mahocky, tenhocky, namhoc, loaihk, ngaybatdau, ngayketthuc } = termModal.data;
      if (termModal.mode === 'add') {
        await axiosClient.post('/admin/hocky', {
          mahocky,
          tenhocky,
          namhoc,
          loaihk,
          ngaybatdau,
          ngayketthuc,
        });
        showToast('Thêm học kỳ thành công!');
      } else {
        await axiosClient.put(`/admin/hocky/${mahocky}`, {
          tenhocky,
          namhoc,
          loaihk,
          ngaybatdau,
          ngayketthuc,
        });
        showToast('Cập nhật học kỳ thành công!');
      }
      setTermModal(null);
      await loadLookups();
      loadCourses();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu học kỳ.', true);
    }
  };

  const handleDeleteTerm = async (mahocky) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa học kỳ ${mahocky}?`)) return;
    try {
      await axiosClient.delete(`/admin/hocky/${mahocky}`);
      showToast(`Đã xóa học kỳ ${mahocky}.`);
      await loadLookups();
      loadCourses();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa học kỳ.', true);
    }
  };

  // --- HỌC PHẦN CRUD ---
  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      const d = courseModal.data;
      if (courseModal.mode === 'add') {
        await axiosClient.post('/admin/hocphan', {
          mahocphan: d.mahocphan,
          tenhocphan: d.tenhocphan,
          mota: d.mota || null,
          makhoa: d.makhoa,
          mahocky: d.mahocky,
          magiangvien: d.magiangvien,
        });
        showToast('Thêm học phần thành công!');
      } else {
        await axiosClient.put(`/admin/hocphan/${d.mahocphan}`, {
          tenhocphan: d.tenhocphan,
          mota: d.mota || null,
          makhoa: d.makhoa,
          mahocky: d.mahocky,
          magiangvien: d.magiangvien,
        });
        showToast('Cập nhật học phần thành công!');
      }
      setCourseModal(null);
      await loadLookups();
      loadCourses();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu học phần.', true);
    }
  };

  const handleDeleteCourse = async (mahocphan) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa học phần ${mahocphan}?`)) return;
    try {
      await axiosClient.delete(`/admin/hocphan/${mahocphan}`);
      showToast(`Đã xóa học phần ${mahocphan}.`);
      await loadLookups();
      loadCourses();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa học phần.', true);
    }
  };

  // --- IMPORT HỌC PHẦN ---
  const handleDownloadTemplate = async () => {
    try {
      const blob = await axiosClient.get('/admin/hocphan/import-template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mau_import_hocphan.xlsx';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      showToast('Không thể tải file mẫu học phần.', true);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importTerm) {
      showToast('Vui lòng chọn học kỳ trước khi import học phần.', true);
      return;
    }
    if (!importFile) {
      showToast('Vui lòng chọn file Excel/CSV.', true);
      return;
    }
    setImporting(true);
    try {
      const form = new FormData();
      form.append('mahocky', importTerm);
      form.append('file', importFile);
      const res = await axiosClient.post('/admin/hocphan/import', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportReport(res);
      showToast(`Đã import ${res.imported_count}/${res.total_rows} học phần.`);
      await loadLookups();
      loadCourses();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi import học phần.', true);
    } finally {
      setImporting(false);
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

      {/* TABS + TÌM KIẾM + NÚT THÊM / IMPORT */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-fit items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('hocky')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition cursor-pointer ${
                tab === 'hocky' ? 'bg-[#167A59] text-white shadow-xs' : 'text-slate-600 hover:text-[#0B3B2C]'
              }`}
            >
              <CalendarRange size={14} /> Học kỳ ({terms.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('hocphan')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 transition cursor-pointer ${
                tab === 'hocphan' ? 'bg-[#167A59] text-white shadow-xs' : 'text-slate-600 hover:text-[#0B3B2C]'
              }`}
            >
              <BookOpen size={14} /> Học phần ({courses.length})
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'hocky' ? 'Tìm mã, tên học kỳ, năm học...' : 'Tìm mã hoặc tên học phần...'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/30 sm:w-64"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {tab === 'hocphan' && (
                <button
                  type="button"
                  onClick={() => {
                    setImportOpen(true);
                    setImportReport(null);
                    setImportFile(null);
                    if (!importTerm && terms[0]?.mahocky) setImportTerm(terms[0].mahocky);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-white px-4 py-2 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]/60 transition cursor-pointer"
                >
                  <UploadCloud size={15} /> Import học phần
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  tab === 'hocky'
                    ? setTermModal({ mode: 'add', data: { ...EMPTY_TERM } })
                    : setCourseModal({
                        mode: 'add',
                        data: {
                          ...EMPTY_COURSE,
                          mahocky: filterTerm || terms[0]?.mahocky || '',
                          makhoa: filterKhoa || khoas[0]?.makhoa || '',
                          magiangvien: filterGv || lecturers[0]?.manguoidung || '',
                        },
                      })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] transition cursor-pointer"
              >
                <Plus size={15} />
                <span>{tab === 'hocky' ? 'Thêm học kỳ' : 'Thêm học phần'}</span>
              </button>
            </div>
          </div>
        </div>

        {tab === 'hocphan' && (
          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3">
            <select
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả học kỳ</option>
              {terms.map((t) => (
                <option key={t.mahocky} value={t.mahocky}>
                  {t.tenhocky} • {t.namhoc}
                </option>
              ))}
            </select>
            <select
              value={filterKhoa}
              onChange={(e) => setFilterKhoa(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả khoa</option>
              {khoas.map((k) => (
                <option key={k.makhoa} value={k.makhoa}>
                  {k.tenkhoa}
                </option>
              ))}
            </select>
            <select
              value={filterGv}
              onChange={(e) => setFilterGv(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs outline-none focus:border-[#167A59]"
            >
              <option value="">Tất cả giảng viên</option>
              {lecturers.map((gv) => (
                <option key={gv.manguoidung} value={gv.manguoidung}>
                  {gv.tennguoidung} ({gv.manguoidung})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* BẢNG DỮ LIỆU */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          {tab === 'hocky' ? (
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-[#116146] bg-[#167A59] text-[11px] font-bold uppercase tracking-wider text-white">
                <tr>
                  <th className="px-5 py-3.5">Mã học kỳ</th>
                  <th className="px-5 py-3.5">Tên học kỳ</th>
                  <th className="px-5 py-3.5">Năm học</th>
                  <th className="px-5 py-3.5">Loại</th>
                  <th className="px-5 py-3.5">Thời gian</th>
                  <th className="px-5 py-3.5 text-center">Số HP</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTerms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                      Chưa có học kỳ phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredTerms.map((t) => (
                    <tr key={t.mahocky} className="hover:bg-[#F4FAF6]">
                      <td className="px-5 py-3.5 font-mono font-bold text-[#167A59]">{t.mahocky}</td>
                      <td className="px-5 py-3.5 font-semibold text-[#0B3B2C]">{t.tenhocky}</td>
                      <td className="px-5 py-3.5 text-slate-600">{t.namhoc}</td>
                      <td className="px-5 py-3.5 font-medium text-slate-600">
                        {LOAI_HK_LABELS[t.loaihk] || t.loaihk}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {formatDate(t.ngaybatdau)} → {formatDate(t.ngayketthuc)}
                      </td>
                      <td className="px-5 py-3.5 text-center font-bold text-[#0B3B2C]">{t.sohocphan}</td>
                      <td className="space-x-1.5 px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setTermModal({
                              mode: 'edit',
                              data: {
                                mahocky: t.mahocky,
                                tenhocky: t.tenhocky,
                                namhoc: t.namhoc,
                                loaihk: t.loaihk,
                                ngaybatdau: String(t.ngaybatdau).slice(0, 10),
                                ngayketthuc: String(t.ngayketthuc).slice(0, 10),
                              },
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-[#E5F4EC] hover:text-[#167A59]"
                          title="Sửa"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTerm(t.mahocky)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-[#116146] bg-[#167A59] text-[11px] font-bold uppercase tracking-wider text-white">
                <tr>
                  <th className="px-5 py-3.5">Mã học phần</th>
                  <th className="px-5 py-3.5">Tên học phần</th>
                  <th className="px-5 py-3.5">Lớp</th>
                  <th className="px-5 py-3.5">Khoa</th>
                  <th className="px-5 py-3.5">Học kỳ</th>
                  <th className="px-5 py-3.5">Giảng viên</th>
                  <th className="px-5 py-3.5 text-center">Sĩ số / Phiếu</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                      Đang tải dữ liệu học phần...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                      Chưa có học phần phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  courses.map((c) => (
                    <tr key={c.mahocphan} className="hover:bg-[#F4FAF6]">
                      <td className="px-5 py-3.5 font-mono font-bold text-[#167A59]">{c.mahocphan}</td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#0B3B2C]">{c.tenhocphan}</p>
                        {c.mota && <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{c.mota}</p>}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-700">{c.lop || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600">{c.tenkhoa || c.makhoa}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {c.tenhocky}
                        <span className="block text-[11px] text-slate-400">{c.namhoc}</span>
                      </td>
                      <td className="px-5 py-3.5 text-[#0B3B2C]">
                        {c.tengiangvien || c.magiangvien}
                        <span className="block font-mono text-[10px] text-slate-400">{c.magiangvien}</span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="font-bold text-[#0B3B2C]">{c.siso}</span>
                        <span className="text-slate-400"> / {c.sophieu_danop}</span>
                      </td>
                      <td className="space-x-1.5 px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setCourseModal({
                              mode: 'edit',
                              data: {
                                mahocphan: c.mahocphan,
                                tenhocphan: c.tenhocphan,
                                mota: c.mota || '',
                                makhoa: c.makhoa,
                                mahocky: c.mahocky,
                                magiangvien: c.magiangvien,
                              },
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-[#E5F4EC] hover:text-[#167A59]"
                          title="Sửa"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(c.mahocphan)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* MODAL HỌC KỲ */}
      {termModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveTerm} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B3B2C]">
                {termModal.mode === 'add' ? 'Thêm học kỳ mới' : 'Cập nhật học kỳ'}
              </h3>
              <button type="button" onClick={() => setTermModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mã học kỳ *</label>
                <input
                  required
                  disabled={termModal.mode === 'edit'}
                  placeholder="VD: HK2_2026_2027"
                  value={termModal.data.mahocky}
                  onChange={(e) => setTermModal((m) => ({ ...m, data: { ...m.data, mahocky: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Loại học kỳ *</label>
                <select
                  value={termModal.data.loaihk}
                  onChange={(e) => setTermModal((m) => ({ ...m, data: { ...m.data, loaihk: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="HK1">Học kỳ I (HK1)</option>
                  <option value="HK2">Học kỳ II (HK2)</option>
                  <option value="HK_He">Học kỳ Hè (HK_He)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tên học kỳ *</label>
                <input
                  required
                  placeholder="VD: Học kỳ II"
                  value={termModal.data.tenhocky}
                  onChange={(e) => setTermModal((m) => ({ ...m, data: { ...m.data, tenhocky: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Năm học *</label>
                <input
                  required
                  placeholder="VD: 2026-2027"
                  value={termModal.data.namhoc}
                  onChange={(e) => setTermModal((m) => ({ ...m, data: { ...m.data, namhoc: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày bắt đầu *</label>
                <input
                  required
                  type="date"
                  value={termModal.data.ngaybatdau}
                  onChange={(e) => setTermModal((m) => ({ ...m, data: { ...m.data, ngaybatdau: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ngày kết thúc *</label>
                <input
                  required
                  type="date"
                  value={termModal.data.ngayketthuc}
                  onChange={(e) => setTermModal((m) => ({ ...m, data: { ...m.data, ngayketthuc: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setTermModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146]">
                Lưu học kỳ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL HỌC PHẦN */}
      {courseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveCourse} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B3B2C]">
                {courseModal.mode === 'add' ? 'Thêm học phần mới' : 'Cập nhật học phần'}
              </h3>
              <button type="button" onClick={() => setCourseModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mã học phần *</label>
                <input
                  required
                  disabled={courseModal.mode === 'edit'}
                  placeholder="VD: DA23TTB_12627_01"
                  value={courseModal.data.mahocphan}
                  onChange={(e) => setCourseModal((m) => ({ ...m, data: { ...m.data, mahocphan: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Học kỳ *</label>
                <select
                  required
                  value={courseModal.data.mahocky}
                  onChange={(e) => setCourseModal((m) => ({ ...m, data: { ...m.data, mahocky: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">-- Chọn học kỳ --</option>
                  {terms.map((t) => (
                    <option key={t.mahocky} value={t.mahocky}>
                      {t.tenhocky} • {t.namhoc}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tên học phần *</label>
                <input
                  required
                  value={courseModal.data.tenhocphan}
                  onChange={(e) => setCourseModal((m) => ({ ...m, data: { ...m.data, tenhocphan: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Khoa *</label>
                <select
                  required
                  value={courseModal.data.makhoa}
                  onChange={(e) => setCourseModal((m) => ({ ...m, data: { ...m.data, makhoa: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">-- Chọn khoa --</option>
                  {khoas.map((k) => (
                    <option key={k.makhoa} value={k.makhoa}>
                      {k.tenkhoa}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Giảng viên phụ trách *</label>
                <select
                  required
                  value={courseModal.data.magiangvien}
                  onChange={(e) => setCourseModal((m) => ({ ...m, data: { ...m.data, magiangvien: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="">-- Chọn giảng viên --</option>
                  {lecturers.map((gv) => (
                    <option key={gv.manguoidung} value={gv.manguoidung}>
                      {gv.tennguoidung} ({gv.manguoidung})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mô tả</label>
                <textarea
                  rows={2}
                  value={courseModal.data.mota}
                  onChange={(e) => setCourseModal((m) => ({ ...m, data: { ...m.data, mota: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCourseModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146]">
                Lưu học phần
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL IMPORT HỌC PHẦN */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleImportSubmit} className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0B3B2C]">Import học phần từ Excel / CSV</h3>
                <p className="text-[11px] text-slate-500">
                  Cột trong file mẫu: <strong>Mã học phần</strong>, <strong>Tên học phần</strong>,{' '}
                  <strong>Mã khoa</strong>, <strong>Mã giảng viên</strong> (tùy chọn: <strong>Mô tả</strong>).
                </p>
              </div>
              <button type="button" onClick={() => setImportOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-[#CBE9D9]/60 bg-[#F4FAF6] p-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-bold text-[#167A59]">1. Chọn học kỳ áp dụng *</label>
                <select
                  required
                  value={importTerm}
                  onChange={(e) => setImportTerm(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0B3B2C]"
                >
                  <option value="">-- Chọn học kỳ --</option>
                  {terms.map((t) => (
                    <option key={t.mahocky} value={t.mahocky}>
                      {t.tenhocky} • {t.namhoc} ({t.mahocky})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-white px-3.5 py-2 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]"
              >
                <Download size={14} /> Tải file mẫu (.xlsx)
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">2. Chọn tệp Excel (.xlsx) hoặc CSV *</label>
              <input
                required
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-dashed border-[#CBE9D9] bg-white p-3 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#E5F4EC] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#167A59]"
              />
            </div>

            {importReport && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="flex flex-wrap gap-4 font-semibold">
                  <span>Tổng dòng: {importReport.total_rows}</span>
                  <span className="text-emerald-700">Thành công: {importReport.imported_count}</span>
                  <span className="text-amber-700">Bỏ qua/Trùng: {importReport.skipped_count}</span>
                  <span className="text-rose-700">Lỗi: {importReport.errors?.length || 0}</span>
                </div>
                {importReport.errors?.length > 0 && (
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-rose-200 bg-white p-2.5 text-[11px] text-rose-700 space-y-1">
                    {importReport.errors.map((er, idx) => (
                      <div key={idx}>
                        <strong>Dòng {er.row}:</strong> {er.reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setImportOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Đóng
              </button>
              <button
                type="submit"
                disabled={importing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-50"
              >
                <UploadCloud size={14} /> {importing ? 'Đang nhập...' : 'Thực hiện import'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
