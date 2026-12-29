import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const LOAI_CH_LABELS = {
  dongy: 'Mức độ đồng ý (1–5)',
  thoiluong: 'Khối lượng học tập (1–5)',
  tuluan: 'Tự luận (Phân tích NLP)',
};

const EMPTY_BANK = { tenboch: '', mota: '' };
const EMPTY_QUESTION = {
  phan: 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN',
  nhomch: '',
  kyhieuch: '',
  noidungch: '',
  loaich: 'dongy',
  batbuoc: true,
  thutuch: 1,
};

export default function QuestionBankPage() {
  const [banks, setBanks] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loadingBanks, setLoadingBanks] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [toast, setToast] = useState(null);

  const [bankModal, setBankModal] = useState(null);
  const [qModal, setQModal] = useState(null);
  const [activePart, setActivePart] = useState('all');

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const loadBanks = async (preferId = null) => {
    setLoadingBanks(true);
    try {
      const res = await axiosClient.get('/admin/bocauhoi');
      const list = Array.isArray(res) ? res : [];
      setBanks(list);
      const nextId = preferId ?? selectedBankId;
      if (nextId && list.some((b) => b.maboch === nextId)) {
        setSelectedBankId(nextId);
      } else {
        setSelectedBankId(list[0]?.maboch || null);
      }
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải danh sách bộ câu hỏi.', true);
    } finally {
      setLoadingBanks(false);
    }
  };

  const loadQuestions = async (maboch) => {
    if (!maboch) {
      setQuestions([]);
      return;
    }
    setLoadingQuestions(true);
    try {
      const res = await axiosClient.get(`/admin/bocauhoi/${maboch}/cauhoi`);
      setQuestions(Array.isArray(res) ? res : []);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể tải câu hỏi.', true);
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    loadBanks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setActivePart('all');
    loadQuestions(selectedBankId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBankId]);

  const selectedBank = useMemo(
    () => banks.find((b) => b.maboch === selectedBankId) || null,
    [banks, selectedBankId]
  );

  const groupedQuestions = useMemo(() => {
    const partMap = new Map();
    for (const q of questions) {
      const partKey = q.phan || 'Khác';
      if (!partMap.has(partKey)) {
        partMap.set(partKey, { total: 0, groupMap: new Map() });
      }
      const partEntry = partMap.get(partKey);
      partEntry.total += 1;
      const groupKey = q.nhomch || '';
      if (!partEntry.groupMap.has(groupKey)) {
        partEntry.groupMap.set(groupKey, []);
      }
      partEntry.groupMap.get(groupKey).push(q);
    }
    return Array.from(partMap.entries()).map(([phan, entry]) => [
      phan,
      {
        total: entry.total,
        groups: Array.from(entry.groupMap.entries()),
      },
    ]);
  }, [questions]);

  const visibleGroups = useMemo(() => {
    if (activePart === 'all') return groupedQuestions;
    return groupedQuestions.filter(([phan]) => phan === activePart);
  }, [groupedQuestions, activePart]);

  // --- BỘ CÂU HỎI CRUD ---
  const handleSaveBank = async (e) => {
    e.preventDefault();
    try {
      if (bankModal.mode === 'add') {
        const created = await axiosClient.post('/admin/bocauhoi', {
          tenboch: bankModal.data.tenboch,
          mota: bankModal.data.mota || null,
        });
        showToast('Đã tạo bộ câu hỏi mới!');
        setBankModal(null);
        await loadBanks(created?.maboch);
      } else {
        await axiosClient.put(`/admin/bocauhoi/${bankModal.data.maboch}`, {
          tenboch: bankModal.data.tenboch,
          mota: bankModal.data.mota || null,
        });
        showToast('Đã cập nhật bộ câu hỏi!');
        setBankModal(null);
        await loadBanks(bankModal.data.maboch);
      }
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu bộ câu hỏi.', true);
    }
  };

  const handleDeleteBank = async (maboch, e) => {
    e.stopPropagation();
    if (!window.confirm(`Xóa bộ câu hỏi #${maboch}?`)) return;
    try {
      await axiosClient.delete(`/admin/bocauhoi/${maboch}`);
      showToast(`Đã xóa bộ câu hỏi #${maboch}.`);
      await loadBanks(null);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa bộ câu hỏi.', true);
    }
  };

  // --- CÂU HỎI CRUD ---
  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        phan: qModal.data.phan,
        nhomch: qModal.data.nhomch || null,
        kyhieuch: qModal.data.kyhieuch,
        noidungch: qModal.data.noidungch,
        loaich: qModal.data.loaich,
        batbuoc: Boolean(qModal.data.batbuoc),
        thutuch: Number(qModal.data.thutuch) || 1,
      };
      if (qModal.mode === 'add') {
        await axiosClient.post(`/admin/bocauhoi/${selectedBankId}/cauhoi`, payload);
        showToast('Đã thêm câu hỏi!');
      } else {
        await axiosClient.put(`/admin/cauhoi/${qModal.data.macauhoi}`, payload);
        showToast('Đã cập nhật câu hỏi!');
      }
      setQModal(null);
      await loadQuestions(selectedBankId);
      loadBanks(selectedBankId);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Lỗi lưu câu hỏi.', true);
    }
  };

  const handleDeleteQuestion = async (macauhoi) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa câu hỏi này?')) return;
    try {
      await axiosClient.delete(`/admin/cauhoi/${macauhoi}`);
      showToast('Đã xóa câu hỏi.');
      await loadQuestions(selectedBankId);
      loadBanks(selectedBankId);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Không thể xóa câu hỏi.', true);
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

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* CỘT TRÁI: DANH SÁCH BỘ CÂU HỎI */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#0B3B2C]">
                Bộ câu hỏi ({banks.length})
              </h2>
              <button
                type="button"
                onClick={() => setBankModal({ mode: 'add', data: { ...EMPTY_BANK } })}
                className="inline-flex items-center gap-1 rounded-lg bg-[#167A59] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#116146]"
              >
                <Plus size={13} /> Thêm bộ
              </button>
            </div>

            {loadingBanks ? (
              <div className="py-8 text-center text-xs text-slate-400">Đang tải...</div>
            ) : banks.length === 0 ? (
              <div className="rounded-xl bg-[#F4FAF6] p-6 text-center text-xs text-slate-500">
                Chưa có bộ câu hỏi nào. Nhấn &ldquo;Thêm bộ&rdquo; để bắt đầu.
              </div>
            ) : (
              <div className="space-y-2">
                {banks.map((b) => {
                  const active = b.maboch === selectedBankId;
                  return (
                    <div
                      key={b.maboch}
                      onClick={() => setSelectedBankId(b.maboch)}
                      className={`cursor-pointer rounded-xl border p-3.5 transition ${
                        active
                          ? 'border-[#167A59] bg-[#E5F4EC]/50 shadow-2xs'
                          : 'border-slate-200 bg-white hover:border-[#CBE9D9] hover:bg-[#F4FAF6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className={`text-xs font-bold leading-5 ${active ? 'text-[#167A59]' : 'text-[#0B3B2C]'}`}>
                            {b.tenboch}
                          </p>
                          {b.mota && (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{b.mota}</p>
                          )}
                          <p className="mt-2 text-[11px] font-semibold text-slate-600">
                            Mã #{b.maboch} · {b.socauhoi} câu hỏi
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBankModal({
                                mode: 'edit',
                                data: { maboch: b.maboch, tenboch: b.tenboch, mota: b.mota || '' },
                              });
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#167A59]"
                            title="Sửa bộ câu hỏi"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteBank(b.maboch, e)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Xóa bộ câu hỏi"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: DANH SÁCH CÂU HỎI */}
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-[#0B3B2C]">
                  {selectedBank ? selectedBank.tenboch : 'Chưa chọn bộ câu hỏi'}
                </h2>
              </div>
              {selectedBank && (
                <button
                  type="button"
                  onClick={() =>
                    setQModal({
                      mode: 'add',
                      data: { ...EMPTY_QUESTION, thutuch: questions.length + 1 },
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#167A59] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#116146]"
                >
                  <Plus size={14} /> Thêm câu hỏi
                </button>
              )}
            </div>

            {selectedBank && groupedQuestions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActivePart('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    activePart === 'all'
                      ? 'bg-[#167A59] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#F4FAF6]'
                  }`}
                >
                  Tất cả 
                </button>
                {groupedQuestions.map(([phan, entry]) => {
                  const shortLabel = phan.split('.')[0] || phan;
                  const isActive = activePart === phan;
                  return (
                    <button
                      key={phan}
                      type="button"
                      onClick={() => setActivePart(phan)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[#167A59] text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#F4FAF6]'
                      }`}
                    >
                      {shortLabel} 
                    </button>
                  );
                })}
              </div>
            )}

            {!selectedBank ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Vui lòng chọn hoặc tạo một bộ câu hỏi.
              </div>
            ) : loadingQuestions ? (
              <div className="py-12 text-center text-xs text-slate-400">Đang tải danh sách câu hỏi...</div>
            ) : questions.length === 0 ? (
              <div className="rounded-xl bg-[#F4FAF6] py-12 text-center text-xs text-slate-500">
                Bộ câu hỏi này chưa có câu hỏi nào.
              </div>
            ) : (
              <div className="space-y-4">
                {visibleGroups.map(([phan, entry]) => (
                  <div key={phan} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between gap-2 bg-[#167A59] px-4 py-2.5 text-white">
                      <h3 className="text-xs font-bold uppercase tracking-wide">{phan}</h3>
                      <span className="shrink-0 text-[11px] font-semibold text-white/90">
                        {entry.total} câu
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {entry.groups.map(([nhomch, items]) => (
                        <div key={nhomch || '_default'}>
                          {nhomch && (
                            <div className="border-b border-slate-100 bg-[#E5F4EC]/70 px-4 py-2 text-xs font-bold text-[#0B3B2C]">
                              {nhomch}
                            </div>
                          )}
                          <div className="divide-y divide-slate-100">
                            {items.map((q) => (
                              <div
                                key={q.macauhoi}
                                className="flex items-start justify-between gap-3 px-4 py-3 transition hover:bg-[#F4FAF6]"
                              >
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                                    <span className="font-mono font-bold text-[#167A59]">
                                      #{q.thutuch} · {q.kyhieuch}
                                    </span>
                                    <span className="text-slate-300">•</span>
                                    <span className="font-medium text-slate-500">
                                      {LOAI_CH_LABELS[q.loaich] || q.loaich}
                                    </span>
                                    {q.batbuoc && (
                                      <>
                                        <span className="text-slate-300">•</span>
                                        <span className="font-semibold text-rose-600">Bắt buộc</span>
                                      </>
                                    )}
                                  </div>
                                  <p className="text-xs leading-5 text-[#0B3B2C]">{q.noidungch}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setQModal({ mode: 'edit', data: { ...q, nhomch: q.nhomch || '' } })}
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-[#E5F4EC] hover:text-[#167A59]"
                                    title="Sửa câu hỏi"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteQuestion(q.macauhoi)}
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                                    title="Xóa câu hỏi"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL BỘ CÂU HỎI */}
      {bankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveBank} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B3B2C]">
                {bankModal.mode === 'add' ? 'Thêm bộ câu hỏi mới' : 'Cập nhật bộ câu hỏi'}
              </h3>
              <button type="button" onClick={() => setBankModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tên bộ câu hỏi *</label>
              <input
                required
                value={bankModal.data.tenboch}
                onChange={(e) => setBankModal((m) => ({ ...m, data: { ...m.data, tenboch: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mô tả</label>
              <textarea
                rows={3}
                value={bankModal.data.mota}
                onChange={(e) => setBankModal((m) => ({ ...m, data: { ...m.data, mota: e.target.value } }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBankModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146]">
                Lưu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL CÂU HỎI */}
      {qModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveQuestion} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0B3B2C]">
                {qModal.mode === 'add' ? 'Thêm câu hỏi mới' : 'Cập nhật câu hỏi'}
              </h3>
              <button type="button" onClick={() => setQModal(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phần *</label>
                <input
                  required
                  value={qModal.data.phan}
                  onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, phan: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nhóm câu hỏi</label>
                <input
                  placeholder="Để trống nếu không phân nhóm (VD: Phần C, Phần D)"
                  value={qModal.data.nhomch}
                  onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, nhomch: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Ký hiệu câu *</label>
                <input
                  required
                  placeholder="VD: 1.1, 2.3, 4.1"
                  value={qModal.data.kyhieuch}
                  onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, kyhieuch: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Thứ tự *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={qModal.data.thutuch}
                  onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, thutuch: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Loại câu hỏi *</label>
                <select
                  value={qModal.data.loaich}
                  onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, loaich: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="dongy">Mức độ đồng ý (1–5)</option>
                  <option value="thoiluong">Khối lượng học tập (1–5)</option>
                  <option value="tuluan">Tự luận (NLP)</option>
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(qModal.data.batbuoc)}
                    onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, batbuoc: e.target.checked } }))}
                    className="h-4 w-4 accent-[#167A59]"
                  />
                  Câu hỏi bắt buộc trả lời
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nội dung câu hỏi *</label>
                <textarea
                  required
                  rows={3}
                  value={qModal.data.noidungch}
                  onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, noidungch: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setQModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="rounded-xl bg-[#167A59] px-4 py-2 text-xs font-bold text-white hover:bg-[#116146]">
                Lưu câu hỏi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
