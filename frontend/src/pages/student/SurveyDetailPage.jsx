import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Save,
  Send,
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
  { value: 1, label: 'Quá ít' },
  { value: 2, label: 'Hơi ít' },
  { value: 3, label: 'Phù hợp' },
  { value: 4, label: 'Hơi nhiều' },
  { value: 5, label: 'Quá nhiều' },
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

  // Gom nhóm 2 cấp theo Phần (phan) -> Nhóm câu hỏi (nhomch) giữ nguyên thứ tự
  const groupedSections = useMemo(() => {
    const sectionMap = new Map();
    for (const q of questions) {
      const phanKey = q.phan || 'Khảo sát học phần';
      if (!sectionMap.has(phanKey)) {
        sectionMap.set(phanKey, {
          phan: phanKey,
          questions: [],
          groups: [],
          groupMap: new Map(),
        });
      }
      const sec = sectionMap.get(phanKey);
      sec.questions.push(q);

      const nhomKey = q.nhomch || '';
      if (!sec.groupMap.has(nhomKey)) {
        const g = { nhomch: nhomKey, items: [] };
        sec.groupMap.set(nhomKey, g);
        sec.groups.push(g);
      }
      sec.groupMap.get(nhomKey).items.push(q);
    }
    return Array.from(sectionMap.values());
  }, [questions]);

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

      {/* THÔNG TIN HỌC PHẦN (HEADER ĐẦU TRANG) */}
      <section className="overflow-hidden rounded-2xl border border-[#CBE9D9] bg-white shadow-xs">
        {/* Tên học phần căn giữa, nền đậm chữ sáng */}
        <div className="border-b border-[#116146] bg-gradient-to-r from-[#167A59] to-[#0B3B2C] px-5 py-5 text-center sm:px-6 sm:py-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {survey.tenhocphan}
          </h1>
        </div>

        {/* Thân thẻ: 4 thông tin ngang hàng + Thanh tiến độ */}
        <div className="space-y-4 p-5 sm:px-6">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-[#CBE9D9]/70 bg-[#F4FAF6] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-500">Mã học phần: </span>
              <span className="font-mono font-bold text-[#0B3B2C]">{survey.mahocphan}</span>
            </div>

            <div className="rounded-md border border-[#CBE9D9]/70 bg-[#F4FAF6] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-500">Giảng viên: </span>
              <span className="font-bold text-[#0B3B2C]">
                {survey.tengiangvien || 'Chưa cập nhật'}
              </span>
            </div>

            <div className="rounded-md border border-[#CBE9D9]/70 bg-[#F4FAF6] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-500">Học kỳ: </span>
              <span className="font-bold text-[#0B3B2C]">
                {[survey.tenhocky, survey.namhoc].filter(Boolean).join(' · ') || 'Chưa cập nhật'}
              </span>
            </div>

            <div className="rounded-md border border-[#CBE9D9]/70 bg-[#F4FAF6] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-500">Hạn đóng: </span>
              <span className={`font-bold ${isExpired ? 'text-slate-400' : 'text-[#0B3B2C]'}`}>
                {formattedDeadline}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0B3B2C]">Tiến độ hoàn thành biểu mẫu</span>
              <span className="font-bold text-[#0B3B2C]">
                {progress.answered}/{progress.total} câu đã trả lời{' '}
                <span className="text-[#167A59]">({progress.percent}%)</span>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5F4EC]">
              <div
                className="h-full rounded-full bg-[#167A59] transition-all duration-300"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* DANH SÁCH CÂU HỎI */}
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-[#CBE9D9]/80 bg-[#E5F4EC]/70 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#167A59] text-xs font-bold text-white">
              {progress.total}
            </span>
            <h2 className="text-sm font-bold text-[#0B3B2C]">Câu hỏi khảo sát</h2>
          </div>
          <span className="text-xs font-semibold text-rose-500">Câu có dấu * là bắt buộc</span>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
            Bộ câu hỏi chưa có câu hỏi nào.
          </div>
        ) : (
          <div className="space-y-5">
            {groupedSections.map((sec) => {
              const secAnswered = sec.questions.filter((q) =>
                isQuestionAnswered(q, answers[q.macauhoi])
              ).length;
              const secTotal = sec.questions.length;
              const firstScaleQ = sec.questions.find(
                (q) => q.loaich === 'dongy' || q.loaich === 'thoiluong'
              );
              const headerScaleOptions = firstScaleQ
                ? firstScaleQ.loaich === 'thoiluong'
                  ? THOILUONG_OPTIONS
                  : DONGY_OPTIONS
                : null;
              const isAllScaleSameType =
                Boolean(headerScaleOptions) &&
                sec.questions.every((q) => q.loaich === firstScaleQ.loaich);

              return (
                <section
                  key={sec.phan}
                  className="overflow-hidden rounded-2xl border border-[#CBE9D9] bg-white shadow-xs"
                >
                  {/* HEADER CỦA PHẦN */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBE9D9] bg-[#E5F4EC] px-5 py-3.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#0B3B2C] sm:text-sm">
                      {sec.phan}
                    </h3>
                    <span className="text-[11px] font-bold text-[#167A59]">
                      {secAnswered}/{secTotal} câu đã trả lời
                    </span>
                  </div>

                  {/* THANH THANG ĐIỂM CHUNG (DESKTOP) NẾU CẢ PHẦN CÙNG LOẠI THANG ĐO */}
                  {isAllScaleSameType && (
                    <div className="hidden md:grid md:grid-cols-[72px_1fr_repeat(5,minmax(78px,94px))] items-center border-b border-slate-200 bg-[#F4FAF6] text-[11px] font-bold text-[#0B3B2C]">
                      <div className="px-4 py-3 text-center text-slate-500">STT</div>
                      <div className="px-4 py-3">Nội dung tiêu chí đánh giá</div>
                      {headerScaleOptions.map((opt) => (
                        <div
                          key={opt.value}
                          className="border-l border-slate-200/70 px-1.5 py-2.5 text-center leading-tight"
                        >
                          <span className="block text-xs font-extrabold text-[#167A59]">
                            [{opt.value}]
                          </span>
                          <span className="mt-0.5 block text-[10px] font-semibold text-slate-600">
                            {opt.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* CÁC NHÓM & CÂU HỎI TRONG PHẦN */}
                  <div className="divide-y divide-slate-100">
                    {sec.groups.map((grp) => (
                      <div key={grp.nhomch || 'default'}>
                        {grp.nhomch && (
                          <div className="border-b border-slate-100 border-l-4 border-l-[#167A59] bg-[#F4FAF6]/80 px-5 py-2.5 text-xs font-bold text-[#0B3B2C]">
                            {grp.nhomch}
                          </div>
                        )}

                        <div className="divide-y divide-slate-100">
                          {grp.items.map((q, idx) => {
                            const ans = answers[q.macauhoi];
                            const answered = isQuestionAnswered(q, ans);
                            const scaleOptions =
                              q.loaich === 'dongy'
                                ? DONGY_OPTIONS
                                : q.loaich === 'thoiluong'
                                ? THOILUONG_OPTIONS
                                : [];

                            if (q.loaich === 'tuluan') {
                              const textVal = ans?.noidungvanban || '';
                              return (
                                <div key={q.macauhoi} className="space-y-2.5 p-5">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <p className="text-sm font-medium text-[#0B3B2C]">
                                      <span className="mr-2 font-mono text-xs font-bold text-[#167A59]">
                                        {q.kyhieuch}
                                      </span>
                                      {q.noidungch}
                                      {q.batbuoc && <span className="ml-1 text-rose-500">*</span>}
                                    </p>
                                    {answered && (
                                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#167A59]">
                                        <Check size={13} />
                                        Đã nhập
                                      </span>
                                    )}
                                  </div>
                                  <textarea
                                    rows={3}
                                    maxLength={1000}
                                    value={textVal}
                                    disabled={readOnly}
                                    onChange={(event) => updateText(q.macauhoi, event.target.value)}
                                    placeholder="Nhập ý kiến nhận xét của bạn..."
                                    className="w-full resize-none rounded-xl border border-slate-200 bg-[#F4FAF6]/50 p-3.5 text-xs text-[#0B3B2C] placeholder-slate-400 outline-none transition focus:border-[#167A59] focus:bg-white focus:ring-2 focus:ring-[#CBE9D9]/40 disabled:cursor-not-allowed disabled:opacity-70"
                                  />
                                  <div className="text-right text-[10px] text-slate-400">
                                    {textVal.length}/1000 ký tự
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={q.macauhoi}
                                className={`transition hover:bg-[#F4FAF6]/75 ${
                                  idx % 2 === 1 ? 'bg-slate-50/35' : 'bg-white'
                                }`}
                              >
                                {/* DESKTOP MATRIX ROW */}
                                <div className="hidden md:grid md:grid-cols-[72px_1fr_repeat(5,minmax(78px,94px))] items-center">
                                  <div className="px-4 py-3.5 text-center font-mono text-xs font-bold text-[#167A59]">
                                    {q.kyhieuch}
                                  </div>
                                  <div className="px-4 py-3.5 pr-5">
                                    <p className="text-[13px] leading-relaxed font-medium text-[#0B3B2C]">
                                      {q.noidungch}
                                      {q.batbuoc && <span className="ml-1 text-rose-500">*</span>}
                                    </p>
                                  </div>
                                  {scaleOptions.map((option) => {
                                    const selected = Number(ans?.diem) === option.value;
                                    return (
                                      <div
                                        key={option.value}
                                        className="flex h-full items-center justify-center border-l border-slate-100 py-3"
                                      >
                                        <button
                                          type="button"
                                          disabled={readOnly}
                                          title={`${option.value} - ${option.label}`}
                                          aria-label={`Câu ${q.kyhieuch}: ${option.value} - ${option.label}`}
                                          onClick={() => updateScore(q.macauhoi, option.value)}
                                          className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer ${
                                            selected
                                              ? 'border-[#167A59] bg-[#167A59] text-white shadow-sm ring-2 ring-[#CBE9D9]'
                                              : 'border-[#CBE9D9] bg-white text-[#0B3B2C]/70 hover:border-[#167A59] hover:bg-[#E5F4EC] hover:text-[#167A59]'
                                          }`}
                                        >
                                          {option.value}
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>

                                {/* MOBILE CARD VIEW */}
                                <div className="space-y-3 p-4 md:hidden">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-xs leading-relaxed font-medium text-[#0B3B2C]">
                                      <span className="mr-1.5 font-mono font-bold text-[#167A59]">
                                        {q.kyhieuch}
                                      </span>
                                      {q.noidungch}
                                      {q.batbuoc && <span className="ml-1 text-rose-500">*</span>}
                                    </p>
                                    {answered && (
                                      <Check size={14} className="mt-0.5 shrink-0 text-[#167A59]" />
                                    )}
                                  </div>
                                  <div className="grid grid-cols-5 gap-1.5">
                                    {scaleOptions.map((option) => {
                                      const selected = Number(ans?.diem) === option.value;
                                      return (
                                        <button
                                          key={option.value}
                                          type="button"
                                          disabled={readOnly}
                                          onClick={() => updateScore(q.macauhoi, option.value)}
                                          className={`flex flex-col items-center justify-center rounded-lg border px-1 py-2 text-center transition disabled:cursor-not-allowed disabled:opacity-70 ${
                                            selected
                                              ? 'border-[#167A59] bg-[#167A59] text-white shadow-xs'
                                              : 'border-[#CBE9D9] bg-white text-slate-700 hover:bg-[#E5F4EC]/50'
                                          }`}
                                        >
                                          <span className="text-sm font-bold">{option.value}</span>
                                          <span
                                            className={`mt-0.5 text-[9.5px] leading-tight ${
                                              selected ? 'text-white/90' : 'text-slate-500'
                                            }`}
                                          >
                                            {option.label}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0B3B2C] shadow-2xs transition hover:bg-slate-50 disabled:opacity-60"
            >
              <Save size={14} className="text-slate-500" />
              <span>{saving ? 'Đang lưu...' : 'Lưu bản nháp'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              disabled={submitting || questions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#167A59] px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#116146] disabled:opacity-60"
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
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F4EC] text-[#167A59]">
              <Send size={24} />
            </div>

            <h3 className="mt-4 text-base font-bold text-[#0B3B2C]">
              Xác nhận nộp phiếu khảo sát?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Bạn đang nộp đánh giá cho học phần{' '}
              <strong className="text-[#0B3B2C]">{survey.tenhocphan}</strong>. Sau khi nộp,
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
                className="rounded-xl bg-[#167A59] px-5 py-2 text-xs font-bold text-white hover:bg-[#116146] disabled:opacity-60"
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
