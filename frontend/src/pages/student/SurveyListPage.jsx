import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileQuestion,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

export default function SurveyListPage() {
  const navigate = useNavigate();

  const [surveys, setSurveys] = useState([]);
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('all');
  const [selectedStatusDropdown, setSelectedStatusDropdown] = useState('all');
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const [surveysRes, termsRes] = await Promise.allSettled([
        axiosClient.get('/student/surveys'),
        axiosClient.get('/student/surveys/terms'),
      ]);

      if (surveysRes.status === 'fulfilled' && surveysRes.value) {
        const rawList = Array.isArray(surveysRes.value)
          ? surveysRes.value
          : Array.isArray(surveysRes.value?.data)
          ? surveysRes.value.data
          : [];

        const mapped = rawList.map((item) => ({
          madotks: item.madotks,
          tendotks: item.tendotks,
          mahocphan: item.mahocphan,
          tenhocphan: item.tenhocphan,
          tenkhoa: item.tenkhoa || '',
          tengiangvien: item.tengiangvien || 'Chưa phân công',
          lecturer_initials: (item.tengiangvien || 'GV')
            .trim()
            .split(' ')
            .filter(Boolean)
            .slice(-2)
            .map((w) => w[0])
            .join('')
            .toUpperCase(),
          mahocky: item.mahocky,
          term_label: item.tenhocky ? `${item.tenhocky} (${item.namhoc || ''})` : 'Học kỳ',
          deadline: item.tgketthuc
            ? new Date(item.tgketthuc).toLocaleDateString('vi-VN')
            : 'Đang mở',
          trangthai: item.trangthai || 'chua_lam',
        }));

        setSurveys(mapped);
      }

      if (termsRes.status === 'fulfilled' && termsRes.value) {
        const rawTerms = Array.isArray(termsRes.value)
          ? termsRes.value
          : Array.isArray(termsRes.value?.data)
          ? termsRes.value.data
          : [];
        setTerms(rawTerms);
      }
    } catch (err) {
      console.error('Lỗi nạp danh sách khảo sát:', err);
    } finally {
      setLoading(false);
    }
  };

  const tabCounts = useMemo(
    () => ({
      all: surveys.length,
      chua_lam: surveys.filter((s) => s.trangthai === 'chua_lam').length,
      dang_lam: surveys.filter((s) => s.trangthai === 'dang_lam').length,
      da_hoan_thanh: surveys.filter((s) => s.trangthai === 'da_hoan_thanh').length,
      da_het_han: surveys.filter((s) => s.trangthai === 'da_het_han').length,
    }),
    [surveys]
  );

  const filteredSurveys = useMemo(() => {
    return surveys.filter((item) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const match =
          item.tenhocphan.toLowerCase().includes(q) ||
          item.mahocphan.toLowerCase().includes(q) ||
          item.tengiangvien.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (selectedTerm !== 'all' && String(item.mahocky) !== String(selectedTerm)) {
        return false;
      }

      if (selectedStatusDropdown !== 'all' && item.trangthai !== selectedStatusDropdown) {
        return false;
      }

      if (activeTab !== 'all' && item.trangthai !== activeTab) {
        return false;
      }

      return true;
    });
  }, [surveys, searchTerm, selectedTerm, selectedStatusDropdown, activeTab]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedTerm('all');
    setSelectedStatusDropdown('all');
    setActiveTab('all');
  };

  return (
    <div className="space-y-5 pb-8">
      {/* THANH BỘ LỌC */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nhập tên học phần, mã học phần hoặc giảng viên..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-9 pr-9 text-xs text-[#253B3C] placeholder-slate-400 outline-none transition focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="w-full sm:w-64">
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none transition focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30"
            >
              <option value="all">Tất cả học kỳ</option>
              {terms.map((t) => (
                <option key={t.mahocky} value={t.mahocky}>
                  {t.tenhocky} • Niên khóa {t.namhoc}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-52">
            <select
              value={selectedStatusDropdown}
              onChange={(e) => setSelectedStatusDropdown(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="chua_lam">Chưa thực hiện</option>
              <option value="dang_lam">Đang làm dở</option>
              <option value="da_hoan_thanh">Đã hoàn thành</option>
              <option value="da_het_han">Đã hết hạn</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw size={14} className="text-slate-500" />
            <span>Đặt lại bộ lọc</span>
          </button>
        </div>

        {/* PILL TABS */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {[
            { id: 'all', label: 'Tất cả', count: tabCounts.all, color: 'bg-slate-100 text-slate-700' },
            { id: 'chua_lam', label: 'Chưa thực hiện', count: tabCounts.chua_lam, color: 'bg-slate-100 text-slate-600' },
            { id: 'dang_lam', label: 'Đang làm', count: tabCounts.dang_lam, color: 'bg-amber-100 text-amber-800' },
            { id: 'da_hoan_thanh', label: 'Đã hoàn thành', count: tabCounts.da_hoan_thanh, color: 'bg-emerald-100 text-emerald-800' },
            { id: 'da_het_han', label: 'Đã hết hạn', count: tabCounts.da_het_han, color: 'bg-rose-100 text-rose-800' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#087F8C] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-[#253B3C]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : tab.color
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BẢNG DANH SÁCH HỌC PHẦN KHẢO SÁT */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5 whitespace-nowrap">Mã HP</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Tên học phần & Khoa</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Giảng viên phụ trách</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Học kỳ</th>
                <th className="px-5 py-3.5 whitespace-nowrap">Hạn khảo sát</th>
                <th className="px-5 py-3.5 whitespace-nowrap text-center">Trạng thái</th>
                <th className="px-5 py-3.5 whitespace-nowrap text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredSurveys.map((item) => {
                const isNotStarted = item.trangthai === 'chua_lam';
                const isInProgress = item.trangthai === 'dang_lam';
                const isCompleted = item.trangthai === 'da_hoan_thanh';
                const isExpired = item.trangthai === 'da_het_han';
                const targetUrl = `/student/surveys/${item.madotks}/${encodeURIComponent(item.mahocphan)}`;

                return (
                  <tr key={`${item.madotks}-${item.mahocphan}`} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="font-mono text-[11px] font-semibold text-[#253B3C]">
                        {item.mahocphan}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-bold text-[#253B3C]">{item.tenhocphan}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.tenkhoa}</p>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D9F3EF] font-bold text-[10px] text-[#087F8C]">
                          {item.lecturer_initials}
                        </span>
                        <span className="font-medium text-[#253B3C]">{item.tengiangvien}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                      {item.term_label}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      {isCompleted ? (
                        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                          <CheckCircle2 size={13} className="text-emerald-500" />
                          <span>Đã nộp bài</span>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-[#253B3C]">
                            <Calendar size={13} className={isExpired ? 'text-rose-500' : 'text-amber-500'} />
                            <span>{item.deadline}</span>
                          </div>
                          <span
                            className={`block text-[11px] font-semibold ${
                              isExpired ? 'text-rose-500' : 'text-amber-600'
                            }`}
                          >
                            {isExpired ? '• Đã hết hạn' : '• Đang mở khảo sát'}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-center">
                      {isNotStarted && (
                        <span className="inline-flex items-center text-[11px] font-medium text-slate-600">
                          Chưa thực hiện
                        </span>
                      )}
                      {isInProgress && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Đang làm dở
                        </span>
                      )}
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 size={12} className="text-emerald-600" />
                          Đã hoàn thành
                        </span>
                      )}
                      {isExpired && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                          Đã hết hạn
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      {isNotStarted && (
                        <button
                          type="button"
                          onClick={() => navigate(targetUrl)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#16A6A1]"
                        >
                          <span>Bắt đầu</span>
                          <ArrowRight size={13} />
                        </button>
                      )}
                      {isInProgress && (
                        <button
                          type="button"
                          onClick={() => navigate(targetUrl)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#69C9BD] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#087F8C] shadow-2xs transition hover:bg-[#D9F3EF]/60"
                        >
                          <Edit3 size={13} />
                          <span>Tiếp tục</span>
                        </button>
                      )}
                      {isCompleted && (
                        <button
                          type="button"
                          onClick={() => navigate(targetUrl)}
                          className="text-xs font-semibold text-slate-500 hover:text-[#087F8C] transition"
                        >
                          Xem lại phiếu
                        </button>
                      )}
                      {isExpired && (
                        <span className="text-[11px] text-slate-400">Đã đóng</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredSurveys.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      {surveys.length === 0 ? <ClipboardList size={24} /> : <FileQuestion size={24} />}
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      {surveys.length === 0
                        ? 'Chưa có học phần nào cần khảo sát'
                        : 'Không tìm thấy học phần phù hợp'}
                    </p>
                    <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
                      {surveys.length === 0
                        ? 'Hiện tại chưa có đợt khảo sát đang mở cho các học phần bạn đăng ký.'
                        : 'Hãy thử tìm từ khóa khác hoặc đặt lại bộ lọc.'}
                    </p>
                    {surveys.length > 0 && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
                      >
                        <RotateCcw size={13} />
                        <span>Đặt lại bộ lọc</span>
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Hiển thị {filteredSurveys.length} / {surveys.length} học phần
          </span>
        </div>
      </div>
    </div>
  );
}
