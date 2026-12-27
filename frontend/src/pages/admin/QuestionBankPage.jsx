import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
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
    loadQuestions(selectedBankId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBankId]);

  const selectedBank = useMemo(
    () => banks.find((b) => b.maboch === selectedBankId) || null,
    [banks, selectedBankId]
  );

  const groupedQuestions = useMemo(() => {
    const map = new Map();
    for (const q of questions) {
      const key = q.phan || 'Khác';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(q);
    }
    return Array.from(map.entries());
  }, [questions]);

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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#253B3C] sm:text-2xl">Quản lý Bộ câu hỏi khảo sát</h1>
          <p className="text-xs text-slate-500">
            Chọn một bộ câu hỏi ở cột trái để thêm, sửa, xóa và sắp xếp các câu hỏi bên phải.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBankModal({ mode: 'add', data: { ...EMPTY_BANK } })}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#087F8C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#16A6A1]"
        >
          <Plus size={15} /> Thêm bộ câu hỏi
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* CỘT TRÁI: DANH SÁCH BỘ CÂU HỎI */}
        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <ClipboardList size={15} className="text-[#087F8C]" /> Bộ câu hỏi ({banks.length})
            </h2>

            {loadingBanks ? (
              <div className="py-8 text-center text-xs text-slate-400">Đang tải...</div>
            ) : banks.length === 0 ? (
              <div className="rounded-xl bg-[#F5FBFA] p-6 text-center text-xs text-slate-500">
                Chưa có bộ câu hỏi nào. Nhấn &ldquo;Thêm bộ câu hỏi&rdquo; để bắt đầu.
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
                          ? 'border-[#087F8C] bg-[#D9F3EF]/50 shadow-2xs'
                          : 'border-slate-200 bg-white hover:border-[#69C9BD] hover:bg-[#F5FBFA]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className={`text-xs font-bold ${active ? 'text-[#087F8C]' : 'text-[#253B3C]'}`}>
                            {b.tenboch}
                          </p>
                          {b.mota && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{b.mota}</p>
                          )}
                          <p className="mt-2 text-[11px] font-semibold text-slate-600">
                            Mã #{b.maboch} • {b.socauhoi} câu hỏi
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBankModal({
                                mode: 'edit',
                                data: { maboch: b.maboch, tenboch: b.tenboch, mota: b.mota || '' },
                              });
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#087F8C]"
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
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-sm font-bold text-[#253B3C]">
                  {selectedBank ? selectedBank.tenboch : 'Chưa chọn bộ câu hỏi'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedBank
                    ? `${questions.length} câu hỏi • ${selectedBank.mota || 'Không có mô tả'}`
                    : 'Chọn một bộ câu hỏi bên trái để xem chi tiết.'}
                </p>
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F8C] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#16A6A1]"
                >
                  <Plus size={14} /> Thêm câu hỏi
                </button>
              )}
            </div>

            {!selectedBank ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Vui lòng chọn hoặc tạo một bộ câu hỏi.
              </div>
            ) : loadingQuestions ? (
              <div className="py-12 text-center text-xs text-slate-400">Đang tải danh sách câu hỏi...</div>
            ) : questions.length === 0 ? (
              <div className="rounded-xl bg-[#F5FBFA] py-12 text-center text-xs text-slate-500">
                Bộ câu hỏi này chưa có câu hỏi nào.
              </div>
            ) : (
              <div className="space-y-5">
                {groupedQuestions.map(([phan, items]) => (
                  <div key={phan} className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-[#087F8C]">
                      {phan} ({items.length})
                    </h3>
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {items.map((q) => (
                        <div key={q.macauhoi} className="flex flex-col gap-2 p-3.5 hover:bg-[#F5FBFA] sm:flex-row sm:items-start sm:justify-between">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="font-mono font-bold text-[#087F8C]">#{q.thutuch} · {q.kyhieuch}</span>
                              <span className="text-slate-300">•</span>
                              <span className="font-semibold text-slate-600">{LOAI_CH_LABELS[q.loaich] || q.loaich}</span>
                              {q.batbuoc && (
                                <span className="font-semibold text-rose-600">• Bắt buộc</span>
                              )}
                            </div>
                            {q.nhomch && (
                              <p className="text-[11px] font-medium text-slate-500">{q.nhomch}</p>
                            )}
                            <p className="text-xs leading-5 text-[#253B3C]">{q.noidungch}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                            <button
                              type="button"
                              onClick={() => setQModal({ mode: 'edit', data: { ...q, nhomch: q.nhomch || '' } })}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-[#D9F3EF] hover:text-[#087F8C]"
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
            )}
          </div>
        </div>
      </div>

      {/* MODAL BỘ CÂU HỎI */}
      {bankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={handleSaveBank} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#253B3C]">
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
              <button type="submit" className="rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-bold text-white hover:bg-[#16A6A1]">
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
              <h3 className="text-base font-bold text-[#253B3C]">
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
                    className="h-4 w-4 accent-[#087F8C]"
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
              <button type="submit" className="rounded-xl bg-[#087F8C] px-4 py-2 text-xs font-bold text-white hover:bg-[#16A6A1]">
                Lưu câu hỏi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
