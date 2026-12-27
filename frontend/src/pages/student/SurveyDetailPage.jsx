import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Save,
  Send,
  User,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const DONGY_OPTIONS = [
  { value: 1, label: 'Hoàn toàn không đồng ý' },
  { value: 2, label: 'Không đồng ý' },
  { value: 3, label: 'Phân vân / Trung lập' },
  { value: 4, label: 'Đồng ý' },
  { value: 5, label: 'Hoàn toàn đồng ý' },
];

const THOILUONG_OPTIONS = [
  { value: 1, label: 'Dưới 20%' },
  { value: 2, label: 'Từ 20% - 40%' },
  { value: 3, label: 'Từ 40% - 60%' },
  { value: 4, label: 'Từ 60% - 80%' },
  { value: 5, label: 'Trên 80%' },
];

const EMPTY_QUESTIONS = [];

const isQuestionAnswered = (question, answer) => {
  if (!answer) return false;
  if (question.loaich === 'tuluan') {
    return typeof answer.noidungvanban === 'string' && answer.noidungvanban.trim().length > 0;
  }
  return answer.diem !== null && answer.diem !== undefined && answer.diem >= 1 && answer.diem <= 5;
};

const getErrorMessage = (error) =>
  error.response?.data?.detail || error.message || 'Đã xảy ra lỗi, vui lòng thử lại.';

export default function SurveyDetailPage() {
  const { madotks, mahocphan } = useParams();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [notification, setNotification] = useState(null);

  const encodedCourseCode = encodeURIComponent(mahocphan || '');

  useEffect(() => {
    let active = true;

    const loadSurvey = async () => {
      try {
        if (!madotks || !mahocphan) throw new Error('Thiếu mã đợt khảo sát hoặc mã học phần.');
        const res = await axiosClient.get(`/student/surveys/${madotks}/${encodedCourseCode}`);
        if (!active) return;

        const detail = res?.data || res;
        if (!detail || !Array.isArray(detail.cauhoi)) {
          throw new Error('Dữ liệu khảo sát trả về không hợp lệ.');
        }

        const restored = {};
        (detail.cautraloi_daluu || []).forEach((item) => {
          restored[item.macauhoi] = {
            diem: item.diem ?? null,
            noidungvanban: item.noidungvanban || '',
          };
        });

        setSurvey(detail);
        setAnswers(restored);
        setLoadError('');
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSurvey();
    return () => {
      active = false;
    };
  }, [madotks, mahocphan, encodedCourseCode]);

  useEffect(() => {
    if (!notification) return undefined;
    const timer = window.setTimeout(() => setNotification(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notification]);

  const questions = survey?.cauhoi ?? EMPTY_QUESTIONS;
  const progress = useMemo(() => {
    const answered = questions.filter((q) => isQuestionAnswered(q, answers[q.macauhoi])).length;
    const total = questions.length;
    return {
      answered,
      total,
      percent: total ? Math.round((answered / total) * 100) : 0,
    };
  }, [answers, questions]);

  const updateScore = (macauhoi, diem) => {
    setAnswers((prev) => ({
      ...prev,
      [macauhoi]: { ...(prev[macauhoi] || {}), diem, noidungvanban: null },
    }));
  };

  const updateText = (macauhoi, noidungvanban) => {
    setAnswers((prev) => ({
      ...prev,
      [macauhoi]: { ...(prev[macauhoi] || {}), diem: null, noidungvanban },
    }));
  };

  const buildPayload = () => ({
    cautraloi: questions.map((q) => {
      const a = answers[q.macauhoi];
      return {
        macauhoi: q.macauhoi,
        diem: q.loaich === 'tuluan' ? null : a?.diem ?? null,
        noidungvanban: q.loaich === 'tuluan' ? a?.noidungvanban || null : null,
      };
    }),
  });

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const res = await axiosClient.post(
        `/student/surveys/${madotks}/${encodedCourseCode}/save-draft`,
        buildPayload()
      );
      setNotification({
        type: 'success',
        message: res?.message || 'Đã lưu bản nháp thành công.',
      });
    } catch (error) {
      setNotification({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitSurvey = async () => {
    setSubmitting(true);
    try {
      const res = await axiosClient.post(
        `/student/surveys/${madotks}/${encodedCourseCode}/submit`,
        buildPayload()
      );
      setShowSubmitModal(false);
      setNotification({
        type: 'success',
        message: res?.message || 'Nộp khảo sát thành công.',
      });
      window.setTimeout(() => navigate('/student/surveys'), 1500);
    } catch (error) {
      setShowSubmitModal(false);
      setNotification({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Đang tải dữ liệu khảo sát...
      </div>
    );
  }

  if (loadError || !survey) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <AlertCircle className="mx-auto text-rose-600" size={28} />
        <p className="mt-3 text-sm font-semibold text-rose-800">Không thể tải khảo sát</p>
        <p className="mt-1 text-xs text-rose-700">
          {loadError || 'Không tìm thấy thông tin khảo sát.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/student/surveys')}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm"
        >
          <ArrowLeft size={14} />
          Quay lại danh sách
        </button>
      </div>
    );
  }

  const isCompleted = survey.trangthai === 'da_hoan_thanh';
  const isExpired = survey.trangthai === 'da_het_han';
  const readOnly = isCompleted || isExpired;
  const formattedDeadline =
    survey.tgketthuc && !Number.isNaN(new Date(survey.tgketthuc).getTime())
      ? new Date(survey.tgketthuc).toLocaleString('vi-VN')
      : 'Chưa có thông tin';

  return (
    <div className="space-y-6 pb-20">
      {notification && (
        <div
          role="status"
          className={`fixed right-6 top-20 z-50 flex max-w-md items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg ${
            notification.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {notification.type === 'error' ? (
            <AlertCircle size={16} className="shrink-0" />
          ) : (
            <CheckCircle2 size={16} className="shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* THÔNG TIN HỌC PHẦN */}
      <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div>
          <span className="inline-block font-mono text-[11px] font-bold text-slate-500">
            MÃ HP: {survey.mahocphan} • {survey.tendotks}
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#253B3C]">
            {survey.tenhocphan}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">{survey.tenkhoa}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9F3EF] text-[#087F8C]">
              <User size={18} />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Giảng viên giảng dạy</p>
              <p className="text-xs font-bold text-[#253B3C]">
                {survey.tengiangvien || 'Chưa cập nhật'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9F3EF] text-[#087F8C]">
              <Calendar size={18} />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-400">Học kỳ áp dụng</p>
              <p className="text-xs font-bold text-[#253B3C]">
                {[survey.tenhocky, survey.namhoc].filter(Boolean).join(' · ') || 'Chưa cập nhật'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-amber-200/70 bg-amber-50/60 px-4 py-2.5 text-xs text-amber-900">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          <span>
            <strong>Thời hạn đóng khảo sát:</strong> {formattedDeadline}
          </span>
        </div>

        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Tiến độ hoàn thành biểu mẫu</span>
            <span className="font-bold text-[#253B3C]">
              {progress.answered}/{progress.total} câu đã trả lời{' '}
              <span className="text-emerald-600">({progress.percent}%)</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* DANH SÁCH CÂU HỎI */}
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-slate-100/80 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#087F8C] text-xs font-bold text-white">
              {progress.total}
            </span>
            <h2 className="text-sm font-bold text-[#253B3C]">Câu hỏi khảo sát</h2>
          </div>
          <span className="text-xs font-semibold text-rose-500">Câu có dấu * là bắt buộc</span>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            Bộ câu hỏi chưa có câu hỏi nào.
          </div>
        ) : (
          questions.map((q) => {
            const ans = answers[q.macauhoi];
            const answered = isQuestionAnswered(q, ans);
            const scaleOptions =
              q.loaich === 'dongy'
                ? DONGY_OPTIONS
                : q.loaich === 'thoiluong'
                ? THOILUONG_OPTIONS
                : [];

            return (
              <div
                key={q.macauhoi}
                className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <span className="text-[#087F8C]">{q.kyhieuch}</span>
                    <span>•</span>
                    <span>{q.phan}</span>
                    {q.nhomch && (
                      <>
                        <span>•</span>
                        <span>{q.nhomch}</span>
                      </>
                    )}
                  </div>
                  {answered && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                      <Check size={13} />
                      Đã trả lời
                    </span>
                  )}
                </div>

                <p className="text-sm font-medium text-[#253B3C]">
                  {q.noidungch}
                  {q.batbuoc && <span className="ml-1 text-rose-500">*</span>}
                </p>

                {(q.loaich === 'dongy' || q.loaich === 'thoiluong') && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                    {scaleOptions.map((option) => {
                      const selected = Number(ans?.diem) === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          disabled={readOnly}
                          onClick={() => updateScore(q.macauhoi, option.value)}
                          className={`flex h-full flex-col items-center justify-center rounded-xl border p-3 text-center transition disabled:cursor-not-allowed disabled:opacity-70 ${
                            selected
                              ? 'border-[#087F8C] bg-[#087F8C] text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-base font-bold">{option.value}</span>
                          <span
                            className={`mt-1 text-[11px] leading-tight ${
                              selected ? 'font-medium text-white/90' : 'text-slate-500'
                            }`}
                          >
                            {option.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.loaich === 'tuluan' && (
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={ans?.noidungvanban || ''}
                    disabled={readOnly}
                    onChange={(event) => updateText(q.macauhoi, event.target.value)}
                    placeholder="Nhập ý kiến nhận xét của bạn..."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs text-[#253B3C] placeholder-slate-400 outline-none transition focus:border-[#087F8C] focus:bg-white focus:ring-2 focus:ring-[#69C9BD]/30 disabled:cursor-not-allowed disabled:opacity-70"
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {isCompleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 size={15} />
          Bạn đã hoàn thành và nộp phiếu khảo sát này.
        </div>
      )}

      {/* NÚT THAO TÁC */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => navigate('/student/surveys')}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={14} />
          <span>Quay lại danh sách</span>
        </button>

        {!readOnly && (
          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={saving || submitting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#253B3C] shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
            >
              <Save size={14} className="text-slate-500" />
              <span>{saving ? 'Đang lưu...' : 'Lưu bản nháp'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              disabled={submitting || questions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#16A6A1] disabled:opacity-60"
            >
              <span>Gửi khảo sát</span>
              <Send size={13} />
            </button>
          </div>
        )}
      </div>

      {/* MODAL XÁC NHẬN NỘP */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D9F3EF] text-[#087F8C]">
              <Send size={24} />
            </div>

            <h3 className="mt-4 text-base font-bold text-[#253B3C]">
              Xác nhận nộp phiếu khảo sát?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Bạn đang nộp đánh giá cho học phần{' '}
              <strong className="text-[#253B3C]">{survey.tenhocphan}</strong>. Sau khi nộp,
              phiếu khảo sát sẽ được khóa.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSubmitSurvey}
                disabled={submitting}
                className="rounded-xl bg-[#087F8C] px-5 py-2 text-xs font-bold text-white hover:bg-[#16A6A1] disabled:opacity-60"
              >
                {submitting ? 'Đang gửi...' : 'Xác nhận nộp'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
