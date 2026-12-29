import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Search,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const PAGE_SIZE = 10;

export default function EnrollmentImportPage() {
  const fileInputRef = useRef(null);

  const [terms, setTerms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [filterTerm, setFilterTerm] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(true);

  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewFilter, setPreviewFilter] = useState('all'); // 'all' | 'valid' | 'duplicate' | 'error'
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadTerms = async () => {
    try {
      const res = await axiosClient.get('/admin/hocky');
      setTerms(Array.isArray(res) ? res : []);
    } catch {
      // ignore
    }
  };

  const loadEnrollments = async () => {
    setLoadingList(true);
    try {
      const params = {};
      if (filterTerm) params.mahocky = filterTerm;
      if (search.trim()) params.search = search.trim();
      const res = await axiosClient.get('/admin/enrollments', { params });
      setEnrollments(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh sách đăng ký học phần.', true);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadTerms();
  }, []);

  useEffect(() => {
    setPage(1);
    const t = setTimeout(loadEnrollments, search.trim() ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterTerm, search]);

  const handleDownloadTemplate = async () => {
    try {
      const blob = await axiosClient.get('/admin/enrollments/import-template', { responseType: 'blob' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mau_dangky_hocphan.xlsx';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      showToast('Không thể tải file mẫu.', true);
    }
  };

  const handleSelectFile = async (file) => {
    if (!file) return;
    setSelectedFile(file);
    setImportReport(null);
    setPreviewFilter('all');
    setPreviewSearch('');
    setPreviewing(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await axiosClient.post('/admin/enrollments/preview', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPreview(res);
      showToast(`Đã kiểm tra ${res.total_rows} dòng dữ liệu.`);
    } catch (err) {
      setPreview(null);
      showToast(err.response?.data?.detail || 'Không thể đọc tệp Excel/CSV.', true);
    } finally {
      setPreviewing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;
    setImporting(true);
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      const res = await axiosClient.post('/admin/enrollments/import', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(
        `Đã nhập thành công ${res.imported_count} lượt đăng ký (bỏ qua ${res.skipped_count} trùng, ${res.errors?.length || 0} lỗi).`
      );
      setPage(1);
      handleResetUpload();
      await loadEnrollments();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi xác nhận import.', true);
    } finally {
      setImporting(false);
    }
  };

  const handleResetUpload = () => {
    setSelectedFile(null);
    setPreview(null);
    setImportReport(null);
    setPreviewFilter('all');
    setPreviewSearch('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteEnrollment = async (masv, mahocphan) => {
    if (!window.confirm(`Xóa đăng ký học phần ${mahocphan} của SV ${masv}?`)) return;
    try {
      await axiosClient.delete(`/admin/enrollments/${masv}/${mahocphan}`);
      showToast(`Đã xóa đăng ký ${masv} - ${mahocphan}.`);
      loadEnrollments();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa bản ghi đăng ký.', true);
    }
  };

  const filteredPreviewRows = useMemo(() => {
    if (!preview?.rows) return [];
    const q = previewSearch.trim().toLowerCase();
    return preview.rows.filter((r) => {
      if (previewFilter !== 'all' && r.status !== previewFilter) return false;
      if (!q) return true;
      return (
        String(r.masv || '').toLowerCase().includes(q) ||
        String(r.mahocphan || '').toLowerCase().includes(q) ||
        String(r.tensv || '').toLowerCase().includes(q) ||
        String(r.tenhocphan || '').toLowerCase().includes(q)
      );
    });
  }, [preview, previewFilter, previewSearch]);

  const currentStep = importReport ? 3 : preview ? 2 : 1;
  const totalPages = Math.max(1, Math.ceil(enrollments.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedEnrollments = useMemo(
    () => enrollments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [enrollments, safePage]
  );

  return (
    <div className="space-y-5 pb-10">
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

      {/* HEADER + STEPPER */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#0B3B2C] sm:text-2xl">
              Nhập dữ liệu đăng ký học phần
            </h1>

          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CBE9D9] bg-[#F4FAF6] px-4 py-2.5 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]"
          >
            <Download size={15} /> Tải tệp mẫu (.xlsx)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { num: 1, title: 'Tải lên tệp dữ liệu' },
            { num: 2, title: 'Xem trước và Kiểm tra hợp lệ' },
            { num: 3, title: 'Xác nhận và Kết quả'  },
          ].map((s) => {
            const done = currentStep > s.num;
            const active = currentStep === s.num;
            return (
              <div
                key={s.num}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
                  active
                    ? 'border-[#167A59] bg-[#167A59] text-white'
                    : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-500'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? 'bg-white text-[#167A59]'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <CheckCircle2 size={15} /> : s.num}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold">{s.title}</p>
                  <p className={`text-[11px] ${active ? 'text-[#E5F4EC]' : 'opacity-75'}`}>{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* KHU VỰC TẢI LÊN */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => handleSelectFile(e.target.files?.[0])}
        />

        {!selectedFile ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleSelectFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition ${
              dragOver
                ? 'border-[#167A59] bg-[#E5F4EC]/50'
                : 'border-[#CBE9D9] bg-[#F4FAF6] hover:bg-[#E5F4EC]/40'
            }`}
          >
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F4EC] text-[#167A59]">
              <UploadCloud size={24} />
            </span>
            <p className="text-sm font-bold text-[#0B3B2C]">
              Kéo thả tệp Excel/CSV vào đây hoặc nhấn để chọn tệp
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Cấu trúc chuẩn gồm 2 cột: <strong>Mã học phần</strong>, <strong>Mã số sinh viên</strong>
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-dashed border-[#CBE9D9] bg-[#F4FAF6] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <FileSpreadsheet size={22} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0B3B2C]">{selectedFile.name}</p>
                <p className="text-[11px] text-slate-500">
                  Dung lượng: {(selectedFile.size / 1024).toFixed(1)} KB
                  {preview ? ` • Tổng dòng: ${preview.total_rows}` : ''}
                  {previewing ? ' • Đang kiểm tra dữ liệu...' : ''}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B3B2C] hover:bg-slate-50"
              >
                Thay tệp khác
              </button>
              <button
                type="button"
                onClick={handleResetUpload}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        )}
      </div>

      {/* KẾT QUẢ XEM TRƯỚC */}
      {preview && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">Tổng số dòng tệp</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0B3B2C]">{preview.total_rows}</p>
              <p className="text-[11px] text-slate-400">100% dòng đọc được</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-semibold text-emerald-700">Dữ liệu hợp lệ</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-600">{preview.valid_count}</p>
              <p className="text-[11px] text-slate-400">Sẵn sàng nhập hệ thống</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-semibold text-amber-700">Trùng lặp (Bỏ qua)</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{preview.duplicate_count}</p>
              <p className="text-[11px] text-slate-400">Đã đăng ký trước đó</p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-semibold text-rose-700">Lỗi không thể nhập</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-600">{preview.error_count}</p>
              <p className="text-[11px] text-slate-400">Sai MSSV hoặc mã HP</p>
            </div>
          </div>

          {importReport && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
              <CheckCircle2 size={18} />
              <span>
                Hoàn tất import: Đã lưu <strong>{importReport.imported_count}</strong> bản ghi hợp lệ, bỏ qua{' '}
                <strong>{importReport.skipped_count}</strong> dòng trùng lặp,{' '}
                <strong>{importReport.errors?.length || 0}</strong> dòng lỗi.
              </span>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                {[
                  { key: 'all', label: `Tất cả (${preview.total_rows})` },
                  { key: 'valid', label: `Hợp lệ (${preview.valid_count})` },
                  { key: 'duplicate', label: `Trùng (${preview.duplicate_count})` },
                  { key: 'error', label: `Lỗi (${preview.error_count})` },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setPreviewFilter(f.key)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      previewFilter === f.key
                        ? 'bg-[#167A59] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-[#E5F4EC]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={previewSearch}
                  onChange={(e) => setPreviewSearch(e.target.value)}
                  placeholder="Tìm MSSV hoặc mã HP..."
                  className="w-full rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#167A59] sm:w-56"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full min-w-[860px] text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Dòng</th>
                    <th className="px-4 py-3">MSSV</th>
                    <th className="px-4 py-3">Sinh viên</th>
                    <th className="px-4 py-3">Mã HP</th>
                    <th className="px-4 py-3">Tên học phần</th>
                    <th className="px-4 py-3">Học kỳ</th>
                    <th className="px-4 py-3">Giảng viên</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPreviewRows.map((r) => (
                    <tr
                      key={`${r.row}-${r.masv}-${r.mahocphan}`}
                      className={
                        r.status === 'error'
                          ? 'bg-rose-50/50'
                          : r.status === 'duplicate'
                          ? 'bg-amber-50/40'
                          : 'hover:bg-[#F4FAF6]'
                      }
                    >
                      <td className="px-4 py-2.5 text-slate-500">{r.row}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#0B3B2C]">{r.masv || '—'}</td>
                      <td className="px-4 py-2.5 font-medium text-[#0B3B2C]">{r.tensv || '—'}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#167A59]">{r.mahocphan || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-700">{r.tenhocphan || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.tenhocky || '—'}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.tengiangvien || '—'}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-bold">
                        {r.status === 'valid' && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 size={13} /> Hợp lệ
                          </span>
                        )}
                        {r.status === 'duplicate' && (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <AlertTriangle size={13} /> Trùng lặp
                          </span>
                        )}
                        {r.status === 'error' && (
                          <span className="inline-flex items-center gap-1 text-rose-700">
                            <XCircle size={13} /> Lỗi
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{r.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 p-4">
              <button
                type="button"
                onClick={handleResetUpload}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tải tệp khác
              </button>
              <button
                type="button"
                disabled={importing || preview.valid_count === 0 || Boolean(importReport)}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#167A59] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#116146] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {importing
                    ? 'Đang nhập dữ liệu...'
                    : importReport
                    ? 'Đã xác nhận nhập'
                    : `Xác nhận nhập ${preview.valid_count} bản ghi hợp lệ`}
                </span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* DANH SÁCH ĐĂNG KÝ HIỆN CÓ */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0B3B2C]">
              Danh sách sinh viên đã đăng ký học phần 
            </h2>
            
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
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
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm MSSV, tên SV, mã HP..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#167A59] focus:bg-white sm:w-64"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-[#116146] bg-[#167A59] text-[11px] font-bold uppercase tracking-wider text-white">
              <tr>
                <th className="px-5 py-3.5">MSSV</th>
                <th className="px-5 py-3.5">Họ tên sinh viên</th>
                <th className="px-5 py-3.5">Lớp SV</th>
                <th className="px-5 py-3.5">Mã học phần</th>
                <th className="px-5 py-3.5">Tên học phần</th>
                <th className="px-5 py-3.5">Học kỳ</th>
                <th className="px-5 py-3.5">Giảng viên</th>
                <th className="px-5 py-3.5 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingList ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Đang tải danh sách đăng ký...
                  </td>
                </tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Chưa có dữ liệu đăng ký học phần.
                  </td>
                </tr>
              ) : (
                paginatedEnrollments.map((row) => (
                  <tr key={`${row.masv}-${row.mahocphan}`} className="hover:bg-[#F4FAF6]">
                    <td className="px-5 py-3 font-mono font-bold text-[#0B3B2C]">{row.masv}</td>
                    <td className="px-5 py-3 font-semibold text-[#0B3B2C]">{row.tensv}</td>
                    <td className="px-5 py-3 text-slate-600">{row.malop || '—'}</td>
                    <td className="px-5 py-3 font-mono font-bold text-[#167A59]">{row.mahocphan}</td>
                    <td className="px-5 py-3 text-slate-700">{row.tenhocphan}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {row.tenhocky}
                      <span className="block text-[11px] text-slate-400">{row.namhoc}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{row.tengiangvien}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteEnrollment(row.masv, row.mahocphan)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="Xóa đăng ký"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {enrollments.length > 0
              ? `Hiển thị ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safePage * PAGE_SIZE,
                  enrollments.length
                )} / ${enrollments.length} lượt đăng ký`
              : '0 lượt đăng ký'}
            {' · '}
            Trang <strong className="text-[#0B3B2C]">{safePage}</strong> / {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Trang trước"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBE9D9] bg-white text-[#167A59] transition hover:bg-[#E5F4EC] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              aria-label="Trang tiếp theo"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBE9D9] bg-white text-[#167A59] transition hover:bg-[#E5F4EC] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
