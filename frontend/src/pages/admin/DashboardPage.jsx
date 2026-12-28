import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ArcElement, Chart as ChartJS, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import axiosClient from '../../api/axiosClient';

ChartJS.register(ArcElement, Tooltip);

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

  const totalNlp = useMemo(
    () => (data?.phanbo_camxuc || []).reduce((sum, s) => sum + s.soluong, 0),
    [data]
  );

  const centerTextPlugin = useMemo(
    () => ({
      id: 'adminCenterNlpCounter',
      beforeDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chartArea) return;
        const centerX = (chartArea.left + chartArea.right) / 2;
        const centerY = (chartArea.top + chartArea.bottom) / 2;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0B3B2C';
        ctx.font = '800 22px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText(String(totalNlp), centerX, centerY - 8);
        ctx.fillStyle = '#64748b';
        ctx.font = '500 11px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('nhận xét', centerX, centerY + 11);
        ctx.restore();
      },
    }),
    [totalNlp]
  );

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

  const sentiments = data.phanbo_camxuc || [];
  const doughnutData = {
    labels: sentiments.map((s) => s.tencamxuc),
    datasets: [
      {
        data: sentiments.map((s) => s.soluong),
        backgroundColor: sentiments.map((s) => SENTIMENT_COLORS[s.tencamxuc] || '#94a3b8'),
        borderColor: '#ffffff',
        borderWidth: 3,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0B3B2C',
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label(ctx) {
            const item = sentiments[ctx.dataIndex];
            return ` ${item?.tencamxuc}: ${item?.soluong || 0} nhận xét (${item?.tyle || 0}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="space-y-5 pb-8">
      {/* 4 CHỈ SỐ TỔNG QUAN CỐT LÕI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 border-t-[#167A59] bg-white p-5 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#CBE9D9] hover:shadow-md">
          <div>
            <span className="text-xs font-semibold text-slate-500">Người dùng & Học phần</span>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-[26px] font-extrabold tracking-tight text-[#0B3B2C]">
                {data.tong_sinhvien}
                <span className="ml-1 text-xs font-semibold text-slate-400">SV</span>
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-[26px] font-extrabold tracking-tight text-[#0B3B2C]">
                {data.tong_giangvien}
                <span className="ml-1 text-xs font-semibold text-slate-400">GV</span>
              </span>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
            <span className="text-slate-500">
              <strong className="font-bold text-[#0B3B2C]">{data.tong_hocphan}</strong> học phần
            </span>
            <button
              type="button"
              onClick={() => navigate('/admin/users')}
              className="inline-flex items-center gap-1 font-semibold text-[#167A59] hover:text-[#116146] cursor-pointer"
            >
              <span>Quản lý</span>
              <ArrowRight size={12} />
            </button>
          </div>
        </div>

        <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 border-t-emerald-500 bg-white p-5 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#CBE9D9] hover:shadow-md">
          <div>
            <span className="text-xs font-semibold text-slate-500">Đợt khảo sát đang mở</span>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-[26px] font-extrabold tracking-tight text-[#167A59]">
                {data.dot_dangmo}
              </span>
              <span className="text-xs font-medium text-slate-400">
                / {data.tong_dotkhaosat} đợt
              </span>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {data.dot_dangmo > 0 ? 'Đang thu thập' : 'Tạm đóng'}
            </span>
            <button
              type="button"
              onClick={() => navigate('/admin/campaigns')}
              className="inline-flex items-center gap-1 font-semibold text-[#167A59] hover:text-[#116146] cursor-pointer"
            >
              <span>Đợt khảo sát</span>
              <ArrowRight size={12} />
            </button>
          </div>
        </div>

        <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 border-t-[#167A59] bg-white p-5 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#CBE9D9] hover:shadow-md">
          <div>
            <span className="text-xs font-semibold text-slate-500">Tỷ lệ hoàn thành</span>
            <p className="mt-3 text-[26px] font-extrabold tracking-tight text-[#0B3B2C]">
              {data.tyle_thamgia}%
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#167A59] to-[#10b981] transition-all duration-300"
                style={{ width: `${Math.min(100, data.tyle_thamgia || 0)}%` }}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <span>Phiếu đã nộp</span>
            <strong className="font-bold text-[#0B3B2C]">
              {data.tong_phieu_danop} / {data.tong_dangky}
            </strong>
          </div>
        </div>

        <div
          className={`group flex flex-col justify-between rounded-2xl border border-slate-200/90 border-t-2 bg-white p-5 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#CBE9D9] hover:shadow-md ${
            data.yeucau_choxuly > 0 ? 'border-t-rose-500' : 'border-t-[#167A59]'
          }`}
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Yêu cầu hỗ trợ</span>
            <div className="mt-3 flex items-baseline gap-2">
              <span
                className={`text-[26px] font-extrabold tracking-tight ${
                  data.yeucau_choxuly > 0 ? 'text-rose-600' : 'text-[#167A59]'
                }`}
              >
                {data.yeucau_choxuly}
              </span>
              <span className="text-xs font-medium text-slate-400">
                {data.yeucau_choxuly > 0 ? 'yêu cầu chờ xử lý' : 'đã xử lý hết'}
              </span>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
            {data.tong_phanhoi_chua_nlp > 0 ? (
              <button
                type="button"
                onClick={() => navigate('/admin/nlp-analysis')}
                className="font-semibold text-amber-600 hover:underline cursor-pointer"
              >
                {data.tong_phanhoi_chua_nlp} chờ NLP
              </button>
            ) : (
              <span className="text-slate-400">Phản hồi hỗ trợ</span>
            )}
            <button
              type="button"
              onClick={() => navigate('/admin/support-requests')}
              className="inline-flex items-center gap-1 font-semibold text-[#167A59] hover:text-[#116146] cursor-pointer"
            >
              <span>{data.yeucau_choxuly > 0 ? 'Xử lý ngay' : 'Xem chi tiết'}</span>
              <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* CẢM XÚC TOÀN HỆ THỐNG & ĐỢT KHẢO SÁT GẦN ĐÂY */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0B3B2C]">Phân bố cảm xúc toàn hệ thống</h2>
              <p className="mt-0.5 text-xs text-slate-500">Tổng hợp phân tích PhoBERT.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/nlp-analysis')}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#167A59] hover:underline cursor-pointer"
            >
              Chi tiết <ArrowRight size={13} />
            </button>
          </div>

          {totalNlp > 0 ? (
            <div className="mt-4 space-y-4">
              <div className="mx-auto h-48 max-w-[240px]">
                <Doughnut
                  data={doughnutData}
                  options={doughnutOptions}
                  plugins={[centerTextPlugin]}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3.5 text-center">
                {sentiments.map((s) => (
                  <div key={s.tencamxuc} className="rounded-xl bg-slate-50/80 px-2 py-2.5">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: SENTIMENT_COLORS[s.tencamxuc] || '#94a3b8' }}
                      />
                      <span>{s.tencamxuc}</span>
                    </div>
                    <p
                      className="mt-1 text-sm font-extrabold"
                      style={{ color: SENTIMENT_COLORS[s.tencamxuc] || '#0B3B2C' }}
                    >
                      {s.tyle}%
                    </p>
                    <p className="text-[10px] text-slate-400">{s.soluong} nhận xét</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-slate-400">
              Chưa có kết quả phân tích NLP.
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0B3B2C]">Đợt khảo sát gần đây</h2>
              <p className="mt-0.5 text-xs text-slate-500">Theo dõi trạng thái và số phiếu đã nộp.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/campaigns')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#167A59] hover:underline cursor-pointer"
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
                  <th className="py-2.5 px-3 text-center">HP / Phiếu</th>
                  <th className="py-2.5 pl-3 text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.dot_gan_nhat.map((d) => {
                  const st = STATUS_LABELS[d.trangthai] || STATUS_LABELS.nhap;
                  return (
                    <tr key={d.madotks} className="hover:bg-[#F4FAF6]/60 transition">
                      <td className="py-3 pr-3 font-semibold text-[#0B3B2C]">{d.tendotks}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {d.tenhocky} ({d.namhoc})
                      </td>
                      <td className="py-3 px-3 text-center">
                        {d.sohocphan_apdung} / <strong>{d.sophieu_danop}</strong>
                      </td>
                      <td className={`py-3 pl-3 text-right font-semibold whitespace-nowrap ${st.cls}`}>
                        ● {st.label}
                      </td>
                    </tr>
                  );
                })}
                {data.dot_gan_nhat.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Chưa có đợt khảo sát nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
