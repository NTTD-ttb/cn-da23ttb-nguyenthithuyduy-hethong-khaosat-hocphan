"""
Module Phân loại Đa nhãn Chủ đề (Multi-label Topic Classification) bằng mDeBERTa-v3 Zero-shot.

Đồng bộ 100% với 7 chủ đề trong bảng `danhmuc_chude` của `db_khaosathocphan`:
- Phương pháp giảng dạy
- Nội dung học phần
- Tài liệu học tập
- Kiểm tra và đánh giá
- Khối lượng học tập
- Tác phong và hỗ trợ sinh viên
- Khác
"""

from typing import Any
from transformers import pipeline

from app.nlp.preprocessing.text_cleaner import clean_text, is_no_opinion

ZERO_SHOT_MODEL = "MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7"
VI_HYPOTHESIS_TEMPLATE = "Nhận xét này nói về {}."

# 6 chủ đề cụ thể (nhãn "Khác" chỉ dùng làm fallback khi không có chủ đề nào đạt ngưỡng)
TOPIC_CANDIDATES = [
    "phương pháp giảng dạy trên lớp",
    "nội dung và kiến thức môn học",
    "tài liệu học tập, giáo trình và slide bài giảng",
    "kiểm tra, thi cử và chấm điểm",
    "khối lượng bài tập và thời lượng học",
    "thái độ và hỗ trợ sinh viên của giảng viên",
]

TOPIC_LABEL_MAPPING = {
    "phương pháp giảng dạy trên lớp": "Phương pháp giảng dạy",
    "nội dung và kiến thức môn học": "Nội dung học phần",
    "tài liệu học tập, giáo trình và slide bài giảng": "Tài liệu học tập",
    "kiểm tra, thi cử và chấm điểm": "Kiểm tra và đánh giá",
    "khối lượng bài tập và thời lượng học": "Khối lượng học tập",
    "thái độ và hỗ trợ sinh viên của giảng viên": "Tác phong và hỗ trợ sinh viên",
}

CONFIDENCE_THRESHOLD = 0.70
MAX_TOPICS = 3


class TopicClassifier:
    """Singleton quản lý mô hình mDeBERTa-v3 Zero-shot Classification."""

    _instance = None
    _classifier = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(TopicClassifier, cls).__new__(cls)
            print(">>> [Topic-Classifier] Đang nạp mô hình mDeBERTa-v3 Zero-shot lên RAM...")
            cls._classifier = pipeline(
                "zero-shot-classification",
                model=ZERO_SHOT_MODEL,
                tokenizer=ZERO_SHOT_MODEL,
            )
            print(">>> [Topic-Classifier] Nạp mô hình chủ đề thành công!")
        return cls._instance

    def predict(self, raw_text: str) -> list[dict[str, Any]]:
        """Dự đoán các chủ đề xuất hiện trong câu nhận xét.

        Returns:
            list[dict]: [{"topic_name": str, "confidence": float}, ...]
        """
        if not raw_text or not raw_text.strip():
            return []

        cleaned = clean_text(raw_text)
        if not cleaned:
            return []

        if is_no_opinion(cleaned):
            return [{"topic_name": "Khác", "confidence": 1.0}]

        result = self._classifier(
            cleaned,
            candidate_labels=TOPIC_CANDIDATES,
            hypothesis_template=VI_HYPOTHESIS_TEMPLATE,
            multi_label=True,
        )

        labels = result.get("labels", [])
        scores = result.get("scores", [])

        detected_topics: list[dict[str, Any]] = []
        for label, score in zip(labels, scores):
            if score >= CONFIDENCE_THRESHOLD:
                topic_name = TOPIC_LABEL_MAPPING.get(label, "Khác")
                detected_topics.append(
                    {
                        "topic_name": topic_name,
                        "confidence": round(float(score), 4),
                    }
                )
                if len(detected_topics) >= MAX_TOPICS:
                    break

        if not detected_topics and scores:
            # Không có chủ đề cụ thể nào đạt ngưỡng → xếp vào "Khác"
            top_score = float(scores[0])
            fallback_conf = round(max(0.5, 1.0 - top_score), 4)
            detected_topics.append(
                {
                    "topic_name": "Khác",
                    "confidence": fallback_conf,
                }
            )

        return detected_topics


topic_analyzer = TopicClassifier()


def predict_topics(text: str) -> list[dict[str, Any]]:
    """Hàm tiện ích gọi nhanh từ pipeline."""
    return topic_analyzer.predict(text)
