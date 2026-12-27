"""
Pipeline Tích hợp Xử lý NLP Phản hồi Sinh viên cho CSDL `db_khaosathocphan`.

Quy trình cho từng câu trả lời văn bản (`cautraloi.noidungvanban`):
1. Tiền xử lý chuẩn hóa bằng `text_cleaner.clean_text` → lưu `cautraloi.noidung_daxuly`.
2. Phân tích cảm xúc bằng PhoBERT (`phobert_sentiment.predict_sentiment`) → lưu `ketqua_camxuc`.
3. Phân loại đa nhãn 7 chủ đề bằng mDeBERTa-v3 Zero-shot (`topic_classifier.predict_topics`) → lưu `cautraloi_chude`.
4. Cập nhật `phanhoi.trangthaiphantich` = 'da_phan_tich' (hoặc 'loi' nếu có ngoại lệ).
"""

from datetime import datetime
from typing import Any

from sqlalchemy.orm import Session

from app.models.v2 import (
    CauTraLoi,
    CauTraLoiChuDe,
    DanhMucCamXuc,
    DanhMucChuDe,
    KetQuaCamXuc,
    PhanHoi,
)
from app.nlp.preprocessing.text_cleaner import clean_text
from app.nlp.sentiment.phobert_sentiment import predict_sentiment
from app.nlp.topic.topic_classifier import predict_topics

SENTIMENT_NAME_MAP = {
    "positive": "Tích cực",
    "neutral": "Trung tính",
    "negative": "Tiêu cực",
}


def analyze_single_phanhoi(db: Session, maphanhoi: int) -> dict[str, Any]:
    """Phân tích toàn bộ câu trả lời văn bản thuộc một phiếu phản hồi."""
    ph = db.get(PhanHoi, maphanhoi)
    if not ph:
        return {"maphanhoi": maphanhoi, "status": "not_found", "analyzed_answers": 0}

    try:
        text_answers = (
            db.query(CauTraLoi)
            .filter(
                CauTraLoi.maphanhoi == maphanhoi,
                CauTraLoi.noidungvanban.isnot(None),
                CauTraLoi.noidungvanban != "",
            )
            .all()
        )

        sentiment_cache = {
            row.tencamxuc: row.macamxuc for row in db.query(DanhMucCamXuc).all()
        }
        topic_cache = {
            row.tenchude: row.machude for row in db.query(DanhMucChuDe).all()
        }

        analyzed_count = 0
        now = datetime.now()

        for ans in text_answers:
            raw_text = (ans.noidungvanban or "").strip()
            if not raw_text:
                continue

            cleaned = clean_text(raw_text)
            ans.noidung_daxuly = cleaned

            # 1. PhoBERT Sentiment
            sent_res = predict_sentiment(cleaned)
            sent_name = SENTIMENT_NAME_MAP.get(sent_res["sentiment_code"], "Trung tính")
            sent_conf = float(sent_res["confidence"])
            macamxuc = sentiment_cache.get(sent_name)

            if macamxuc is not None:
                existing_kq = (
                    db.query(KetQuaCamXuc)
                    .filter(KetQuaCamXuc.macautraloi == ans.macautraloi)
                    .first()
                )
                if existing_kq:
                    existing_kq.macamxuc = macamxuc
                    existing_kq.dotincay = sent_conf
                    existing_kq.thoigianphantich = now
                else:
                    db.add(
                        KetQuaCamXuc(
                            macautraloi=ans.macautraloi,
                            macamxuc=macamxuc,
                            dotincay=sent_conf,
                            thoigianphantich=now,
                        )
                    )

            # 2. mDeBERTa-v3 Zero-shot Multi-label Topics
            topics_res = predict_topics(cleaned)
            db.query(CauTraLoiChuDe).filter(
                CauTraLoiChuDe.macautraloi == ans.macautraloi
            ).delete(synchronize_session=False)

            seen_topic_ids: set[int] = set()
            for t_item in topics_res:
                t_name = t_item["topic_name"]
                t_conf = float(t_item["confidence"])
                machude = topic_cache.get(t_name)
                if machude is not None and machude not in seen_topic_ids:
                    seen_topic_ids.add(machude)
                    db.add(
                        CauTraLoiChuDe(
                            macautraloi=ans.macautraloi,
                            machude=machude,
                            dotincay=t_conf,
                        )
                    )

            analyzed_count += 1

        ph.trangthaiphantich = "da_phan_tich"
        db.commit()
        return {
            "maphanhoi": maphanhoi,
            "status": "da_phan_tich",
            "analyzed_answers": analyzed_count,
        }
    except Exception as exc:
        db.rollback()
        ph_err = db.get(PhanHoi, maphanhoi)
        if ph_err:
            ph_err.trangthaiphantich = "loi"
            db.commit()
        return {
            "maphanhoi": maphanhoi,
            "status": "loi",
            "error": str(exc),
            "analyzed_answers": 0,
        }


def analyze_pending_phanhois(db: Session, madotks: int | None = None) -> dict[str, Any]:
    """Quét và phân tích toàn bộ các phiếu phản hồi đã gửi nhưng chưa phân tích NLP."""
    query = db.query(PhanHoi.maphanhoi).filter(
        PhanHoi.trangthaiphieu == "da_gui",
        PhanHoi.trangthaiphantich != "da_phan_tich",
    )
    if madotks is not None:
        query = query.filter(PhanHoi.madotks == madotks)

    pending_ids = [row[0] for row in query.all()]
    results = []
    success_count = 0
    error_count = 0

    for pid in pending_ids:
        res = analyze_single_phanhoi(db, pid)
        results.append(res)
        if res["status"] == "da_phan_tich":
            success_count += 1
        elif res["status"] == "loi":
            error_count += 1

    return {
        "total_pending": len(pending_ids),
        "success_count": success_count,
        "error_count": error_count,
        "details": results,
    }
