"""Pydantic schemas cho Phân hệ Làm khảo sát của Sinh viên (CSDL mới db_khaosathocphan)."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class StudentSurveyListItem(BaseModel):
    madotks: int
    tendotks: str
    mahocphan: str
    tenhocphan: str
    mota: str | None = None
    tenkhoa: str
    tengiangvien: str
    mahocky: str
    tenhocky: str
    namhoc: str
    trangthai: str = Field(
        ...,
        description="'chua_lam' | 'dang_lam' | 'da_hoan_thanh' | 'da_het_han'",
    )
    tgbatdau: datetime
    tgketthuc: datetime
    thoigiangui: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class StudentAnswerItem(BaseModel):
    macauhoi: int
    diem: int | None = Field(None, ge=1, le=5, description="Điểm 1-5 cho câu hỏi 'dongy' hoặc 'thoiluong'")
    noidungvanban: str | None = Field(None, description="Nội dung văn bản cho câu hỏi 'tuluan'")


class StudentSurveySubmitRequest(BaseModel):
    cautraloi: list[StudentAnswerItem]


class QuestionForStudent(BaseModel):
    macauhoi: int
    phan: str
    nhomch: str | None = None
    kyhieuch: str
    noidungch: str
    loaich: str = Field(..., description="'dongy' | 'thoiluong' | 'tuluan'")
    batbuoc: bool
    thutuch: int

    model_config = ConfigDict(from_attributes=True)


class CurrentAnswer(BaseModel):
    macauhoi: int
    diem: int | None = None
    noidungvanban: str | None = None

    model_config = ConfigDict(from_attributes=True)


class StudentSurveyDetailResponse(BaseModel):
    madotks: int
    tendotks: str
    mahocphan: str
    tenhocphan: str
    tenkhoa: str
    tengiangvien: str
    mahocky: str
    tenhocky: str
    namhoc: str
    trangthai: str
    tgbatdau: datetime
    tgketthuc: datetime
    thoigiangui: datetime | None = None
    cauhoi: list[QuestionForStudent]
    cautraloi_daluu: list[CurrentAnswer] = []

    model_config = ConfigDict(from_attributes=True)


class SurveySubmitSuccessResponse(BaseModel):
    madotks: int
    mahocphan: str
    trangthai: str
    message: str
    thoigiangui: datetime | None = None
