import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, RotateCcw, Search, X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function LecturerCoursesPage() {
  const navigate = useNavigate();
  const [terms, setTerms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedTerm, setSelectedTerm] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      axiosClient.get('/lecturer/terms'),
      axiosClient.get('/lecturer/courses'),
    ])
      .then(([termsRes, coursesRes]) => {
        if (termsRes.status === 'fulfilled') {
          const tList = Array.isArray(termsRes.value)
            ? termsRes.value
            : termsRes.value?.data || [];
          setTerms(tList);
        }
        if (coursesRes.status === 'fulfilled') {
          const cList = Array.isArray(coursesRes.value)
            ? coursesRes.value
            : coursesRes.value?.data || [];
          setCourses(cList);
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const filteredCourses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return courses.filter((c) => {
      if (selectedTerm !== 'all' && String(c.mahocky) !== selectedTerm) return false;
      if (!q) return true;
      return (
        c.mahocphan.toLowerCase().includes(q) ||
        c.tenhocphan.toLowerCase().includes(q) ||
        c.lop.toLowerCase().includes(q)
      );
    });
  }, [courses, selectedTerm, searchTerm]);

  const handleReset = () => {
    setSelectedTerm('all');
    setSearchTerm('');
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-[#253B3C] sm:text-2xl">
          Học phần phụ trách
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Danh sách các học phần được phân công giảng dạy (chế độ chỉ xem).
        </p>
      </div>

      {/* BỘ LỌC */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã học phần, tên học phần hoặc lớp..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-9 pr-9 text-xs text-[#253B3C] placeholder-slate-400 outline-none transition focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="w-full md:w-64 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none transition focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30"
          >
            <option value="all">Tất cả học kỳ</option>
            {terms.map((t) => (
              <option key={t.mahocky} value={t.mahocky}>
                {t.tenhocky} • {t.namhoc}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw size={14} className="text-slate-500" />
            <span>Đặt lại</span>
          </button>
        </div>
      </div>

      {/* BẢNG DANH SÁCH HỌC PHẦN */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Mã học phần</th>
                <th className="px-5 py-3.5">Tên học phần</th>
                <th className="px-5 py-3.5">Lớp</th>
                <th className="px-5 py-3.5">Học kỳ</th>
                <th className="px-5 py-3.5">Năm học</th>
                <th className="px-5 py-3.5 text-center">Phiếu / Sĩ số</th>
                <th className="px-5 py-3.5 text-right">Kết quả</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Đang tải danh sách học phần...
                  </td>
                </tr>
              ) : filteredCourses.length > 0 ? (
                filteredCourses.map((c) => (
                  <tr key={c.mahocphan} className="transition hover:bg-[#F5FBFA]">
                    <td className="px-5 py-4 font-mono font-bold text-[#087F8C]">
                      {c.mahocphan}
                    </td>
                    <td className="px-5 py-4 font-bold text-[#253B3C]">{c.tenhocphan}</td>
                    <td className="px-5 py-4 font-mono font-semibold text-[#253B3C]">
                      {c.lop}
                    </td>
                    <td className="px-5 py-4 text-slate-600">{c.tenhocky}</td>
                    <td className="px-5 py-4 text-slate-600">{c.namhoc}</td>
                    <td className="px-5 py-4 text-center">
                      <span className="font-bold text-[#253B3C]">{c.sophieu_danop}</span>
                      <span className="text-slate-400"> / {c.siso}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/lecturer/results?mahocky=${encodeURIComponent(c.mahocky)}&mahocphan=${encodeURIComponent(c.mahocphan)}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#16A6A1]"
                      >
                        <BarChart3 size={13} />
                        <span>Xem kết quả</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <BookOpen size={28} className="mx-auto text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-600">
                      Không có học phần phụ trách nào phù hợp.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Hiển thị {filteredCourses.length} / {courses.length} học phần
        </div>
      </div>
    </div>
  );
}
