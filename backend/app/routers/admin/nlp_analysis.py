"""Router Quản lý & Thống kê Phân tích NLP — Dành cho Admin."""

from typing import Any
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_admin
from app.models.user import User
from app.models.nlp import FeedbackAnalysis, FeedbackTopic, SentimentLabel, TopicLabel
from app.models.survey import SurveyAnswer, SurveyResponse, SurveyAssignment, SurveyCampaign
from app.models.import_batch import CourseEnrollment
from app.models.course import CourseSection, Course
from app.models.lecturer import Lecturer
from app.nlp.pipeline import analyze_campaign_feedbacks
from app.services import nlp_analytics_service

router = APIRouter(prefix="/admin/nlp", tags=["Admin - Phân tích NLP Thông minh"])


# --- SCHEMAS CHO RESPONSE ---
class BatchAnalyzeResponse(BaseModel):
    message: str
    campaign_id: int
    total_unprocessed: int
    successfully_processed: int


class SentimentStatItem(BaseModel):
    sentiment_code: str
    sentiment_name: str
    count: int
    percentage: float


class SentimentStatsResponse(BaseModel):
    total_analyzed: int
    details: list[SentimentStatItem]


class TopicStatItem(BaseModel):
    topic_code: str
    topic_name: str
    count: int
    percentage: float


class TopicStatsResponse(BaseModel):
    total_feedbacks: int
    details: list[TopicStatItem]


class TopicSentimentItem(BaseModel):
    topic_code: str
    topic_name: str
    total_mentions: int
    details: list[SentimentStatItem]


class AspectRatingItem(BaseModel):
    topic_code: str
    topic_name: str
    average_score: float | None = None
    score_count: int = 0
    total_mentions: int = 0
    positive_count: int = 0
    neutral_count: int = 0
    negative_count: int = 0
    positive_percentage: float = 0.0
    negative_percentage: float = 0.0


class FacultyOption(BaseModel):
    faculty_id: int
    faculty_code: str
    faculty_name: str


class SectionOption(BaseModel):
    section_id: int
    section_code: str
    course_id: int
    course_code: str
    course_name: str
    lecturer_id: int
    lecturer_name: str
    faculty_id: int | None = None
    faculty_name: str | None = None


class CourseNlpSummary(BaseModel):
    course_id: int
    course_code: str
    course_name: str
    lecturers: list[str]
    total_comments: int
    analyzed_comments: int
    negative_percentage: float
    teaching_comments: int
    teaching_negative_percentage: float
    average_rating: float | None = None
    respondent_count: int = 0
    sentiment_counts: dict[str, int]
    top_topics: list[TopicStatItem]


class CourseLecturerNlpSummary(BaseModel):
    course_id: int
    course_code: str
    course_name: str
    lecturer_id: int
    lecturer_name: str
    total_comments: int
    analyzed_comments: int
    negative_percentage: float
    teaching_comments: int
    teaching_negative_percentage: float
    average_rating: float | None = None
    respondent_count: int = 0
    sentiment_counts: dict[str, int]
    top_topics: list[TopicStatItem]


class CourseSectionNlpSummary(BaseModel):
    section_id: int
    section_code: str
    course_id: int
    course_code: str
    course_name: str
    lecturer_id: int
    lecturer_name: str
    total_comments: int
    analyzed_comments: int
    negative_percentage: float
    teaching_comments: int
    teaching_negative_percentage: float
    average_rating: float | None = None
    respondent_count: int = 0
    sentiment_counts: dict[str, int]
    top_topics: list[TopicStatItem]


class NlpAnalyticsResponse(BaseModel):
    campaign_id: int
    course_id: int | None
    faculty_id: int | None = None
    lecturer_id: int | None = None
    section_id: int | None = None
    total_comments: int
    analyzed_comments: int
    pending_comments: int
    average_rating: float | None = None
    rating_count: int = 0
    respondent_count: int = 0
    sentiment_details: list[SentimentStatItem]
    topic_details: list[TopicStatItem]
    topic_sentiments: list[TopicSentimentItem]
    aspect_ratings: list[AspectRatingItem] = Field(default_factory=list)
    courses: list[CourseNlpSummary]
    course_lecturers: list[CourseLecturerNlpSummary]
    course_sections: list[CourseSectionNlpSummary] = Field(default_factory=list)
    faculties: list[FacultyOption] = Field(default_factory=list)
    section_options: list[SectionOption] = Field(default_factory=list)


class TopicConfidenceItem(BaseModel):
    topic_code: str
    topic_name: str
    confidence: float | None


class FeedbackDetailItem(BaseModel):
    analysis_id: int
    original_text: str
    cleaned_text: str | None
    sentiment: str
    sentiment_confidence: float | None
    topics: list[str]
    course_name: str
    lecturer_name: str
    topic_details: list[TopicConfidenceItem] = Field(default_factory=list)
    course_id: int | None = None
    course_code: str | None = None
    section_code: str | None = None


class FeedbackSearchResponse(BaseModel):
    total: int
    items: list[FeedbackDetailItem]


@router.get(
    "/analytics",
    response_model=NlpAnalyticsResponse,
    summary="Tổng hợp NLP theo đợt khảo sát, khoa, học phần, giảng viên và lớp học phần",
)
def get_nlp_analytics(
    campaign_id: int = Query(..., ge=1, description="Đợt khảo sát"),
    course_id: int | None = Query(None, ge=1, description="Lọc theo học phần"),
    faculty_id: int | None = Query(None, ge=1, description="Lọc theo khoa"),
    lecturer_id: int | None = Query(None, ge=1, description="Lọc theo giảng viên"),
    section_id: int | None = Query(None, ge=1, description="Lọc theo lớp học phần"),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return nlp_analytics_service.get_campaign_analytics(
        db=db,
        campaign_id=campaign_id,
        course_id=course_id,
        faculty_id=faculty_id,
        lecturer_id=lecturer_id,
        section_id=section_id,
    )


@router.get(
    "/feedback-search",
    response_model=FeedbackSearchResponse,
    summary="Tìm kiếm và phân trang nhận xét đã phân tích",
)
def search_nlp_feedback(
    campaign_id: int = Query(..., ge=1, description="Đợt khảo sát"),
    course_id: int | None = Query(None, ge=1, description="Lọc theo học phần"),
    faculty_id: int | None = Query(None, ge=1, description="Lọc theo khoa"),
    lecturer_id: int | None = Query(None, ge=1, description="Lọc theo giảng viên"),
    section_id: int | None = Query(None, ge=1, description="Lọc theo lớp học phần"),
    sentiment: str | None = Query(None, description="positive, neutral hoặc negative"),
    topic: str | None = Query(None, description="Mã chủ đề"),
    search: str | None = Query(None, max_length=300, description="Tìm trong nội dung nhận xét"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return nlp_analytics_service.search_feedback(
        db=db,
        campaign_id=campaign_id,
        course_id=course_id,
        faculty_id=faculty_id,
        lecturer_id=lecturer_id,
        section_id=section_id,
        sentiment=sentiment,
        topic=topic,
        search=search,
        skip=skip,
        limit=limit,
    )


# --- 1. API KÍCH HOẠT PHÂN TÍCH HÀNG LOẠT ---
@router.post(
    "/batch-analyze/{campaign_id}",
    response_model=BatchAnalyzeResponse,
    status_code=status.HTTP_200_OK,
    summary="Kích hoạt phân tích tự động toàn bộ phản hồi văn bản của một đợt khảo sát",
)
def run_batch_analyze(
    campaign_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    campaign = db.get(SurveyCampaign, campaign_id)
    if not campaign:
        from fastapi import HTTPException
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Đợt khảo sát không tồn tại.")

    stats_res = analyze_campaign_feedbacks(db, campaign_id)

    return BatchAnalyzeResponse(
        message="Quá trình phân tích NLP hoàn tất!",
        campaign_id=campaign_id,
        total_unprocessed=stats_res["total_unprocessed"],
        successfully_processed=stats_res["successfully_processed"],
    )


# --- 2. API THỐNG KÊ CẢM XÚC (VẼ BIỂU ĐỒ TRÒN) ---
@router.get(
    "/sentiment-stats",
    response_model=SentimentStatsResponse,
    summary="Thống kê tỷ lệ cảm xúc (Tích cực, Trung tính, Tiêu cực)",
)
def get_sentiment_stats(
    campaign_id: int | None = Query(None, description="Lọc theo đợt khảo sát"),
    course_id: int | None = Query(None, description="Lọc theo học phần"),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = (
        db.query(SentimentLabel.sentiment_code, SentimentLabel.sentiment_name, func.count(FeedbackAnalysis.analysis_id))
        .join(FeedbackAnalysis, SentimentLabel.sentiment_id == FeedbackAnalysis.sentiment_id)
        .join(SurveyAnswer, FeedbackAnalysis.answer_id == SurveyAnswer.answer_id)
        .join(SurveyResponse, SurveyAnswer.response_id == SurveyResponse.response_id)
        .join(SurveyAssignment, SurveyResponse.assignment_id == SurveyAssignment.assignment_id)
    )

    if campaign_id:
        query = query.filter(SurveyAssignment.campaign_id == campaign_id)
    if course_id:
        query = (
            query.join(CourseEnrollment, SurveyAssignment.enrollment_id == CourseEnrollment.enrollment_id)
            .join(CourseSection, CourseEnrollment.section_id == CourseSection.section_id)
            .filter(CourseSection.course_id == course_id)
        )

    results = query.group_by(SentimentLabel.sentiment_code, SentimentLabel.sentiment_name).all()

    total = sum(r[2] for r in results)
    details: list[SentimentStatItem] = []

    for r in results:
        code, name, count = r
        pct = round((count / total * 100), 2) if total > 0 else 0.0
        details.append(SentimentStatItem(sentiment_code=code, sentiment_name=name, count=count, percentage=pct))

    return SentimentStatsResponse(total_analyzed=total, details=details)


# --- 3. API THỐNG KÊ CHỦ ĐỀ (VẼ BIỂU ĐỒ CỘT) ---
@router.get(
    "/topic-stats",
    response_model=TopicStatsResponse,
    summary="Thống kê tần suất phân bố 7 chủ đề đào tạo",
)
def get_topic_stats(
    campaign_id: int | None = Query(None, description="Lọc theo đợt khảo sát"),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = (
        db.query(TopicLabel.topic_code, TopicLabel.topic_name, func.count(FeedbackTopic.analysis_id))
        .join(FeedbackTopic, TopicLabel.topic_id == FeedbackTopic.topic_id)
        .join(FeedbackAnalysis, FeedbackTopic.analysis_id == FeedbackAnalysis.analysis_id)
        .join(SurveyAnswer, FeedbackAnalysis.answer_id == SurveyAnswer.answer_id)
        .join(SurveyResponse, SurveyAnswer.response_id == SurveyResponse.response_id)
        .join(SurveyAssignment, SurveyResponse.assignment_id == SurveyAssignment.assignment_id)
    )

    if campaign_id:
        query = query.filter(SurveyAssignment.campaign_id == campaign_id)

    results = query.group_by(TopicLabel.topic_code, TopicLabel.topic_name).all()
    total_mentions = sum(r[2] for r in results)
    details: list[TopicStatItem] = []

    for r in results:
        code, name, count = r
        pct = round((count / total_mentions * 100), 2) if total_mentions > 0 else 0.0
        details.append(TopicStatItem(topic_code=code, topic_name=name, count=count, percentage=pct))

    return TopicStatsResponse(total_feedbacks=total_mentions, details=details)


# --- 4. API DANH SÁCH PHẢN HỒI VĂN BẢN (ẨN DANH SINH VIÊN) ---
@router.get(
    "/feedback-list",
    response_model=list[FeedbackDetailItem],
    summary="Xem danh sách chi tiết các nhận xét và kết quả AI dự đoán (ẩn danh)",
)
def get_feedback_list(
    campaign_id: int | None = Query(None, description="Lọc theo đợt khảo sát"),
    sentiment: str | None = Query(None, description="Lọc theo cảm xúc: 'positive', 'negative', 'neutral'"),
    topic: str | None = Query(None, description="Lọc theo mã chủ đề: 'teaching', 'material'..."),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    query = (
        db.query(
            FeedbackAnalysis,
            SurveyAnswer.answer_text,
            SentimentLabel.sentiment_name,
            Course.course_name,
            Lecturer.full_name.label("lecturer_name"),
        )
        .join(SurveyAnswer, FeedbackAnalysis.answer_id == SurveyAnswer.answer_id)
        .join(SurveyResponse, SurveyAnswer.response_id == SurveyResponse.response_id)
        .join(SurveyAssignment, SurveyResponse.assignment_id == SurveyAssignment.assignment_id)
        .join(CourseEnrollment, SurveyAssignment.enrollment_id == CourseEnrollment.enrollment_id)
        .join(CourseSection, CourseEnrollment.section_id == CourseSection.section_id)
        .join(Course, CourseSection.course_id == Course.course_id)
        .join(Lecturer, CourseSection.lecturer_id == Lecturer.lecturer_id)
        .outerjoin(SentimentLabel, FeedbackAnalysis.sentiment_id == SentimentLabel.sentiment_id)
    )

    if campaign_id:
        query = query.filter(SurveyAssignment.campaign_id == campaign_id)
    if sentiment:
        query = query.filter(SentimentLabel.sentiment_code == sentiment)
    if topic:
        query = (
            query.join(FeedbackTopic, FeedbackAnalysis.analysis_id == FeedbackTopic.analysis_id)
            .join(TopicLabel, FeedbackTopic.topic_id == TopicLabel.topic_id)
            .filter(TopicLabel.topic_code == topic)
        )

    rows = query.offset(skip).limit(limit).all()
    items: list[FeedbackDetailItem] = []

    for row in rows:
        analysis, original_text, sentiment_name, course_name, lecturer_name = row
        # Lấy danh sách các topic của analysis này
        topics = (
            db.query(TopicLabel.topic_name)
            .join(FeedbackTopic, TopicLabel.topic_id == FeedbackTopic.topic_id)
            .filter(FeedbackTopic.analysis_id == analysis.analysis_id)
            .all()
        )
        topic_names = [t[0] for t in topics]

        items.append(
            FeedbackDetailItem(
                analysis_id=analysis.analysis_id,
                original_text=original_text,
                cleaned_text=analysis.cleaned_text,
                sentiment=sentiment_name or "Chưa xác định",
                sentiment_confidence=float(analysis.sentiment_confidence) if analysis.sentiment_confidence is not None else None,
                topics=topic_names,
                course_name=course_name,
                lecturer_name=lecturer_name,
            )
        )

    return items