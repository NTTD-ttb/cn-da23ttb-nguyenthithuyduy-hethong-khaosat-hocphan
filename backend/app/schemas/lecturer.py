"""Pydantic schemas cho Phân hệ Giảng viên (db_khaosathocphan)."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


# --- 1. HỒ SƠ & ĐỔI MẬT KHẨU ---
class LecturerProfileResponse(BaseModel):
    manguoidung: str
    tennguoidung: str
    email: str
    quyen: str
    sdt: str | None = None
    url_anh: str | None = None
    trangthai: str
    makhoa: str | None = None
    tenkhoa: str | None = None

    model_config = ConfigDict(from_attributes=True)


class LecturerProfileUpdate(BaseModel):
    sdt: str | None = Field(None, max_length=15)
    url_anh: str | None = None


class LecturerChangePassword(BaseModel):
    old_password: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6)
    confirm_password: str = Field(..., min_length=6)


# --- 2. THÔNG BÁO ---
class LecturerNotificationItem(BaseModel):
    matb: int
    tieudetb: str
    noidungtb: str
    thoidiemtb: datetime
    doituongnhan: str
    ten_nguoitao: str | None = None

    model_config = ConfigDict(from_attributes=True)


# --- 3. HỌC KỲ & HỌC PHẦN PHỤ TRÁCH ---
class LecturerTermItem(BaseModel):
    mahocky: str
    tenhocky: str
    namhoc: str
    loaihk: str
    ngaybatdau: str | None = None
    ngayketthuc: str | None = None


class LecturerCourseItem(BaseModel):
    mahocphan: str
    tenhocphan: str
    mota: str | None = None
    lop: str
    tenlop: str | None = None
    makhoa: str
    tenkhoa: str
    mahocky: str
    tenhocky: str
    namhoc: str
    siso: int
    sophieu_danop: int


# --- 4. KẾT QUẢ KHẢO SÁT (ĐỊNH LƯỢNG + NLP) ---
class AspectGroupScore(BaseModel):
    phan: str
    nhomch: str
    diem_tb: float
    soluot_danhgia: int


class WorkloadLevelItem(BaseModel):
    muc: int
    nhan: str
    soluong: int
    tyle: float


class WorkloadQuestionStat(BaseModel):
    phan: str = ""
    macauhoi: int
    kyhieuch: str
    noidungch: str
    tong_luot: int
    phanbo: list[WorkloadLevelItem]


class SentimentStat(BaseModel):
    tencamxuc: str
    soluong: int
    tyle: float


class TopicSentimentStat(BaseModel):
    tenchude: str
    tong_luot: int
    tichcuc: int
    trungtinh: int
    tieucuc: int
    tyle_tieucuc: float


class LecturerResultsOverviewResponse(BaseModel):
    mahocky: str | None = None
    mahocphan: str | None = None
    tong_phieu: int
    tong_siso: int
    tyle_thamgia: float
    diem_tb_chung: float | None = None
    tong_nhanxet_vanban: int
    da_phantich_nlp: int
    nhom_tieuchi: list[AspectGroupScore]
    khoiluong_hoctap: list[WorkloadQuestionStat]
    phanbo_camxuc: list[SentimentStat]
    chude_camxuc: list[TopicSentimentStat]


# --- 5. PHẢN HỒI VĂN BẢN ẨN DANH (TUYỆT ĐỐI KHÔNG CÓ masv) ---
class AnonymousFeedbackTopic(BaseModel):
    tenchude: str
    dotincay: float


class AnonymousFeedbackItem(BaseModel):
    macautraloi: int
    mahocphan: str
    tenhocphan: str
    kyhieuch: str
    noidungch: str
    noidungvanban: str
    noidung_daxuly: str | None = None
    tencamxuc: str | None = None
    dotincay_camxuc: float | None = None
    chudes: list[AnonymousFeedbackTopic] = Field(default_factory=list)
    thoigiangui: datetime | None = None


class AnonymousFeedbackListResponse(BaseModel):
    total: int
    items: list[AnonymousFeedbackItem]


# --- 6. ĐỀ XUẤT CẢI THIỆN (GEMINI AI) ---
class AiRecommendationRequest(BaseModel):
    mahocky: str | None = None
    mahocphan: str | None = None


class AiActionItem(BaseModel):
    tieude: str
    noidung: str
    mucdo_uutien: str = Field("Trung bình", description="'Cao' | 'Trung bình' | 'Thấp'")


class AiRecommendationResponse(BaseModel):
    tomtat: str
    diem_manh: list[str]
    van_de_can_luu_y: list[str]
    de_xuat_cai_thien: list[AiActionItem]
    nguon: str = Field(..., description="'gemini' | 'rule_based'")
    model_name: str | None = None
