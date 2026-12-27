import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LifeBuoy,
  UploadCloud,
  Users,
} from 'lucide-react';
import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import axiosClient from '../../api/axiosClient';

ChartJS.register(ArcElement, Tooltip, Legend);

const SENTIMENT_COLORS = {
  'Tích cực': '#10b981',
  'Trung tính': '#f59e0b',
  'Tiêu cực': '#ef4444',
};

const STATUS_LABELS = {
  nhap: { label: 'Bản nháp', cls: 'text-slate-600' },
  lenlich: { label: 'Lên lịch', cls: 'text-amber-700' },
  dangmo: { label: 'Đang mở', cls: 'text-emerald-700' },
  dadong: { label: 'Đã đóng', cls: 'text-rose-600' },
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axiosClient
      .get('/admin/dashboard')
      .then((res) => setData(res?.data || res))
      .catch((err) => console.error('Lỗi tải dashboard:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
        Đang tải dữ liệu tổng quan...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700">
        Không thể tải dữ liệu bảng điều khiển.
      </div>
    );
  }

  const totalNlp = data.phanbo_camxuc.reduce((sum, s) => sum + s.soluong, 0);
  const doughnutData = {
    labels: data.phanbo_camxuc.map((s) => s.tencamxuc),
    datasets: [
      {
        data: data.phanbo_camxuc.map((s) => s.soluong),
        backgroundColor: data.phanbo_camxuc.map((s) => SENTIMENT_COLORS[s.tencamxuc] || '#94a3b8'),
        borderColor: '#ffffff',
        borderWidth: 3,
      },
    ],
  };

  return (
    <div className="space-y-6 pb-8">
      {/* BANNER */}
      <section className="rounded-2xl bg-gradient-to-r from-[#167A59] to-[#0B3B2C] p-6 text-white shadow-sm">
        <h1 className="text-xl font-bold sm:text-2xl">Tổng quan Hệ thống Khảo sát Học phần</h1>
        <p className="mt-1 text-xs text-white/90 sm:text-sm">
          Theo dõi nhanh người dùng, học phần, đợt khảo sát, tiến độ phân tích NLP (PhoBERT & mDeBERTa-v3) và yêu cầu hỗ trợ sinh viên.
        </p>
      </section>

      {/* 6 KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Sinh viên / Giảng viên</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <Users size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">
            {data.tong_sinhvien} <span className="text-base font-medium text-slate-400">SV</span> · {data.tong_giangvien}{' '}
            <span className="text-base font-medium text-slate-400">GV</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Học phần đang quản lý</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <BookOpen size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{data.tong_hocphan}</p>
          <p className="mt-1 text-[11px] text-slate-500">{data.tong_dangky} lượt đăng ký học phần</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đợt khảo sát</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ClipboardCheck size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{data.tong_dotkhaosat}</p>
          <p className="mt-1 text-[11px] text-emerald-700 font-medium">{data.dot_dangmo} đợt đang mở</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Phiếu khảo sát đã nộp</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F4EC] text-[#167A59]">
              <FileText size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#167A59]">
            {data.tong_phieu_danop}{' '}
            <span className="text-base font-medium text-slate-400">/ {data.tong_dangky}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Tỷ lệ tham gia: {data.tyle_thamgia}%</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Phiếu chờ phân tích NLP</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <BrainCircuit size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0B3B2C]">{data.tong_phanhoi_chua_nlp}</p>
          <button
            type="button"
            onClick={() => navigate('/admin/nlp-analysis')}
            className="mt-1 text-[11px] font-semibold text-[#167A59] hover:underline"
          >
            Mở trang phân tích NLP →
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Yêu cầu hỗ trợ chưa xong</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <LifeBuoy size={18} />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-rose-600">{data.yeucau_choxuly}</p>
          <button
            type="button"
            onClick={() => navigate('/admin/support-requests')}
            className="mt-1 text-[11px] font-semibold text-[#167A59] hover:underline"
          >
            Xem và phản hồi →
          </button>
        </div>
      </div>

      {/* CẢM XÚC & ĐỢT GẦN NHẤT */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-5">
          <h2 className="text-sm font-bold text-[#0B3B2C]">Phân bố cảm xúc toàn hệ thống</h2>
          <p className="mt-0.5 text-xs text-slate-500">Tổng hợp từ mô hình PhoBERT.</p>
          <div className="relative mx-auto mt-4 h-64 max-w-xs">
            {totalNlp > 0 ? (
              <>
                <Doughnut
                  data={doughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '65%',
                    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } } },
                  }}
                />
                <div className="pointer-events-none absolute inset-x-0 top-[36%] text-center">
                  <p className="text-2xl font-black text-[#0B3B2C]">{totalNlp}</p>
                  <p className="text-[11px] text-slate-500">nhận xét</p>
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Chưa có kết quả phân tích NLP.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0B3B2C]">Đợt khảo sát gần đây</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/campaigns')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#167A59] hover:underline"
            >
              Quản lý đợt <ArrowRight size={13} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Tên đợt</th>
                  <th className="py-2.5 px-3">Học kỳ</th>
                  <th className="py-2.5 px-3 text-center">Số HP / Phiếu</th>
                  <th className="py-2.5 pl-3 text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.dot_gan_nhat.map((d) => {
                  const st = STATUS_LABELS[d.trangthai] || STATUS_LABELS.nhap;
                  return (
                    <tr key={d.madotks}>
                      <td className="py-3 pr-3 font-semibold text-[#0B3B2C]">{d.tendotks}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {d.tenhocky} ({d.namhoc})
                      </td>
                      <td className="py-3 px-3 text-center">
                        {d.sohocphan_apdung} / <strong>{d.sophieu_danop}</strong>
                      </td>
                      <td className={`py-3 pl-3 text-right font-semibold ${st.cls}`}>
                        ● {st.label}
                      </td>
                    </tr>
                  );
                })}
                {data.dot_gan_nhat.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      Chưa có đợt khảo sát nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E5F4EC]/70 py-2.5 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]"
            >
              <GraduationCap size={14} /> Thêm người dùng
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/enrollment-import')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E5F4EC]/70 py-2.5 text-xs font-bold text-[#167A59] hover:bg-[#E5F4EC]"
            >
              <UploadCloud size={14} /> Import đăng ký HP
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/nlp-analysis')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#167A59] py-2.5 text-xs font-bold text-white hover:bg-[#116146]"
            >
              <BrainCircuit size={14} /> Phân tích AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
