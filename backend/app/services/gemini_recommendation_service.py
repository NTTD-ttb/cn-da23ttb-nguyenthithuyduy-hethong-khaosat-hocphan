"""Service gọi Gemini API để tổng hợp gợi ý cải thiện học phần cho Giảng viên.

Nguyên tắc:
- Chỉ gửi số liệu tổng hợp + nhận xét văn bản ĐÃ ẨN DANH (không có masv, họ tên sinh viên).
- PhoBERT & mDeBERTa-v3 lo phân loại có cấu trúc và thống kê biểu đồ;
  Gemini API đóng vai trò LLM tổng hợp và đề xuất hành động cụ thể bằng tiếng Việt.
- Tự động fallback sang Rule-based nếu chưa có API key hoặc mạng/quota gặp lỗi.
"""

import json
import re
import requests
from typing import Any
from sqlalchemy.orm import Session

from app.core.config import settings
from app.schemas.lecturer import (
    AiActionItem,
    AiRecommendationResponse,
)
from app.services import lecturer_service


def _extract_json_block(raw_text: str) -> dict | None:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if not match:
            return None
        try:
            data = json.loads(match.group(0))
            return data if isinstance(data, dict) else None
        except json.JSONDecodeError:
            return None


def _build_rule_based_fallback(
    overview: Any,
    reason_note: str | None = None,
) -> AiRecommendationResponse:
    diem_manh: list[str] = []
    van_de: list[str] = []
    de_xuat: list[AiActionItem] = []

    for grp in overview.nhom_tieuchi:
        if grp.diem_tb >= 4.2:
            diem_manh.append(f"{grp.nhomch} đạt điểm cao ({grp.diem_tb:.2f}/5).")
        elif grp.diem_tb < 3.5:
            van_de.append(f"{grp.nhomch} có điểm trung bình còn thấp ({grp.diem_tb:.2f}/5).")
            de_xuat.append(
                AiActionItem(
                    tieude="",
                    noidung=(
                        f"Rà soát nội dung và cách triển khai liên quan đến {grp.nhomch} "
                        "dựa trên các phản hồi ẩn danh của sinh viên để nâng mức độ hài lòng."
                    ),
                    mucdo_uutien="Cao" if grp.diem_tb < 3.0 else "Trung bình",
                )
            )

    for topic in overview.chude_camxuc:
        if topic.tong_luot > 0 and topic.tyle_tieucuc >= 30:
            van_de.append(
                f"Chủ đề '{topic.tenchude}' có {topic.tyle_tieucuc:.1f}% phản hồi tiêu cực."
            )
            de_xuat.append(
                AiActionItem(
                    tieude="",
                    noidung=(
                        f"Tập trung rà soát các phản hồi ẩn danh thuộc chủ đề {topic.tenchude} "
                        "và điều chỉnh kế hoạch giảng dạy, học liệu hoặc hỗ trợ sinh viên phù hợp."
                    ),
                    mucdo_uutien="Cao",
                )
            )

    if not de_xuat:
        de_xuat.append(
            AiActionItem(
                tieude="",
                noidung=(
                    "Tiếp tục phát huy các điểm mạnh đang được sinh viên đánh giá cao "
                    "và thường xuyên cập nhật tài liệu, ví dụ thực tế."
                ),
                mucdo_uutien="Thấp",
            )
        )

    tomtat = (
        f"Tổng hợp từ {overview.tong_phieu} phiếu khảo sát "
        f"(điểm TB chung: {overview.diem_tb_chung if overview.diem_tb_chung is not None else 'chưa có'}/5)."
    )
    if reason_note:
        tomtat = f"{tomtat} ({reason_note})"

    return AiRecommendationResponse(
        tomtat=tomtat,
        diem_manh=diem_manh or ["Chưa đủ dữ liệu nổi bật về điểm mạnh."],
        van_de_can_luu_y=van_de,
        de_xuat_cai_thien=de_xuat[:5],
        nguon="rule_based",
        model_name=None,
    )


def generate_recommendations_from_data(
    overview: Any,
    feedback_items: list[Any],
    pham_vi: dict[str, Any],
) -> AiRecommendationResponse:
    if overview.tong_phieu == 0:
        return AiRecommendationResponse(
            tomtat="",
            diem_manh=[],
            van_de_can_luu_y=[],
            de_xuat_cai_thien=[],
            nguon="rule_based",
            model_name=None,
        )

    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return _build_rule_based_fallback(
            overview, "Chưa cấu hình GEMINI_API_KEY, đang dùng nhận định Rule-based"
        )

    summary_payload = {
        "pham_vi": pham_vi,
        "tong_quan": {
            "diem_tb_phan_A_B": overview.diem_tb_chung,
            "tong_nhanxet_vanban": overview.tong_nhanxet_vanban,
            "da_phantich_nlp": overview.da_phantich_nlp,
        },
        "diem_tb_nhom_tieu_chi_A_B": [g.model_dump() for g in overview.nhom_tieuchi],
        "khoi_luong_hoc_tap_phan_C_thang_3_la_phu_hop": [
            {
                "muc": q.noidungch,
                "phanbo": [p.model_dump() for p in q.phanbo],
            }
            for q in overview.khoiluong_hoctap
        ],
        "cam_xuc_phobert": [s.model_dump() for s in overview.phanbo_camxuc],
        "chu_de_mdeberta": [
            t.model_dump() for t in overview.chude_camxuc if t.tong_luot > 0
        ],
        "nhan_xet_an_danh_tieu_bieu": [
            {
                "cau_hoi": fb.kyhieuch,
                "cam_xuc": fb.tencamxuc,
                "chu_de": [c.tenchude for c in fb.chudes],
                "noi_dung": fb.noidungvanban,
            }
            for fb in feedback_items
        ],
    }

    prompt = (
        "Bạn là chuyên gia đảm bảo chất lượng giáo dục đại học. "
        "Hãy phân tích dữ liệu khảo sát học phần đã ẩn danh dưới đây (gồm điểm định lượng Phần A-B, "
        "phân bố tải trọng Phần C trong đó mức 3 'Phù hợp' là lý tưởng, kết quả phân loại cảm xúc PhoBERT "
        "và chủ đề mDeBERTa-v3, cùng các nhận xét mở câu 4.1 và 4.2 của sinh viên). "
        "Trả về DUY NHẤT một đối tượng JSON hợp lệ bằng tiếng Việt theo đúng cấu trúc:\n"
        "{\n"
        '  "tomtat": "",\n'
        '  "diem_manh": ["2-3 điểm mạnh cụ thể về giảng dạy, nội dung, tài liệu hoặc hỗ trợ sinh viên"],\n'
        '  "van_de_can_luu_y": ["1-3 vấn đề chuyên môn, học liệu, thời lượng hoặc thực hành cần lưu ý (nếu có)"],\n'
        '  "de_xuat_cai_thien": [\n'
        '    {"tieude": "", "noidung": "Một đề xuất hành động cụ thể, trực tiếp, khả thi (1-2 câu rõ ràng, không cần tiêu đề chung chung)", "mucdo_uutien": "Trung bình"}\n'
        "  ]\n"
        "}\n"
        "Yêu cầu bắt buộc:\n"
        "- TUYỆT ĐỐI KHÔNG nhận xét hay liệt kê vấn đề về số lượng phiếu ít, sĩ số lớp hoặc tỷ lệ sinh viên tham gia khảo sát (ví dụ: không viết về 'tỷ lệ tham gia còn hạn chế/thấp' hay 'tính đại diện dữ liệu'). Chỉ tập trung vào chất lượng giảng dạy, học liệu, bài tập, thực hành, kiểm tra đánh giá và góp ý của sinh viên.\n"
        "- Đưa ra 3 đến 5 ý đề xuất cải thiện cụ thể, đi thẳng vào việc cần làm, tuyệt đối khách quan, bám sát dữ liệu cung cấp, không bịa số liệu.\n\n"
        f"DỮ LIỆU KHẢO SÁT:\n{json.dumps(summary_payload, ensure_ascii=False)}"
    )

    candidate_models = [settings.GEMINI_MODEL or "gemini-3.1-flash-lite"]
    if "gemini-3-flash-preview" not in candidate_models:
        candidate_models.append("gemini-3-flash-preview")

    last_error = None
    for model_name in candidate_models:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={api_key}"
        )
        try:
            resp = requests.post(
                url,
                json={
                    "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.4,
                        "responseMimeType": "application/json",
                    },
                },
                timeout=25,
            )
            if resp.status_code != 200:
                last_error = f"HTTP {resp.status_code}"
                continue

            body = resp.json()
            text_out = (
                body.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            parsed = _extract_json_block(text_out)
            if not parsed:
                last_error = "Không đọc được JSON từ Gemini"
                continue

            actions: list[AiActionItem] = []
            for item in parsed.get("de_xuat_cai_thien", [])[:5]:
                if isinstance(item, dict) and (item.get("noidung") or item.get("tieude")):
                    priority = str(item.get("mucdo_uutien", "Trung bình")).strip()
                    if priority not in ("Cao", "Trung bình", "Thấp"):
                        priority = "Trung bình"
                    actions.append(
                        AiActionItem(
                            tieude=str(item.get("tieude") or ""),
                            noidung=str(item.get("noidung") or item.get("tieude") or ""),
                            mucdo_uutien=priority,
                        )
                    )

            van_de_filtered = [
                str(x)
                for x in parsed.get("van_de_can_luu_y", [])
                if x
                and "tỷ lệ" not in str(x).lower()
                and "tham gia khảo sát" not in str(x).lower()
                and "tính đại diện" not in str(x).lower()
            ][:5]

            return AiRecommendationResponse(
                tomtat=str(parsed.get("tomtat") or ""),
                diem_manh=[str(x) for x in parsed.get("diem_manh", []) if x][:5],
                van_de_can_luu_y=van_de_filtered,
                de_xuat_cai_thien=actions,
                nguon="gemini",
                model_name=model_name,
            )
        except Exception as exc:
            last_error = str(exc)

    return _build_rule_based_fallback(
        overview, f"Tạm chuyển sang Rule-based do Gemini API lỗi: {last_error}"
    )


def generate_lecturer_recommendations(
    db: Session,
    magiangvien: str,
    mahocky: str | None = None,
    mahocphan: str | None = None,
) -> AiRecommendationResponse:
    overview = lecturer_service.get_lecturer_results_overview(
        db=db,
        magiangvien=magiangvien,
        mahocky=mahocky,
        mahocphan=mahocphan,
    )
    if overview.tong_phieu == 0:
        return AiRecommendationResponse(
            tomtat="",
            diem_manh=[],
            van_de_can_luu_y=[],
            de_xuat_cai_thien=[],
            nguon="rule_based",
            model_name=None,
        )

    feedback_res = lecturer_service.get_lecturer_anonymous_feedbacks(
        db=db,
        magiangvien=magiangvien,
        mahocky=mahocky,
        mahocphan=mahocphan,
        limit=25,
    )

    return generate_recommendations_from_data(
        overview=overview,
        feedback_items=feedback_res.items,
        pham_vi={
            "mahocky": mahocky or "Tất cả học kỳ",
            "mahocphan": mahocphan or "Tất cả học phần phụ trách",
        },
    )
