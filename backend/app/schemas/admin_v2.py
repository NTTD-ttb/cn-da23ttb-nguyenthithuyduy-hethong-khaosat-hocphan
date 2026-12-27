"""Pydantic schemas cho toàn bộ Phân hệ Quản trị viên v2 (`db_khaosathocphan`)."""

from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, Field

from app.schemas.lecturer import (
    AspectGroupScore,
    SentimentStat,
    TopicSentimentStat,
    WorkloadQuestionStat,
)


# --- 1. KHOA & LỚP ---
class KhoaCreate(BaseModel):
    makhoa: str = Field(..., min_length=1, max_length=20)
    tenkhoa: str = Field(..., min_length=1, max_length=150)
    trangthai: str = Field("hoatdong", pattern="^(hoatdong|ngung)$")


class KhoaUpdate(BaseModel):
    tenkhoa: str | None = Field(None, min_length=1, max_length=150)
    trangthai: str | None = Field(None, pattern="^(hoatdong|ngung)$")


class KhoaOut(BaseModel):
    makhoa: str
    tenkhoa: str
    trangthai: str
    ngaytao: datetime
    solop: int = 0
    sogiangvien: int = 0
    sosinhvien: int = 0

    model_config = ConfigDict(from_attributes=True)


class LopCreate(BaseModel):
    malop: str = Field(..., min_length=1, max_length=20)
    tenlop: str = Field(..., min_length=1, max_length=100)
    makhoa: str = Field(..., min_length=1, max_length=20)
    trangthailop: str = Field("hoatdong", pattern="^(hoatdong|ngung)$")


class LopUpdate(BaseModel):
    tenlop: str | None = Field(None, min_length=1, max_length=100)
    makhoa: str | None = Field(None, min_length=1, max_length=20)
    trangthailop: str | None = Field(None, pattern="^(hoatdong|ngung)$")


class LopOut(BaseModel):
    malop: str
    tenlop: str
    trangthailop: str
    makhoa: str
    tenkhoa: str | None = None
    sosinhvien: int = 0
    ngaytao: datetime
    ngaycapnhat: datetime

    model_config = ConfigDict(from_attributes=True)


# --- 2. NGƯỜI DÙNG ---
class UserCreate(BaseModel):
    manguoidung: str = Field(..., min_length=1, max_length=20)
    tennguoidung: str = Field(..., min_length=1, max_length=150)
    email: str = Field(..., min_length=3, max_length=150)
    matkhau: str = Field("123456", min_length=6)
    quyen: str = Field(..., pattern="^(sinhvien|giangvien|quantrivien)$")
    sdt: str | None = Field(None, max_length=15)
    trangthai: str = Field("hoatdong", pattern="^(hoatdong|khoa)$")
    malop: str | None = None
    makhoa: str | None = None


class UserUpdate(BaseModel):
    tennguoidung: str | None = Field(None, min_length=1, max_length=150)
    email: str | None = Field(None, min_length=3, max_length=150)
    quyen: str | None = Field(None, pattern="^(sinhvien|giangvien|quantrivien)$")
    sdt: str | None = Field(None, max_length=15)
    trangthai: str | None = Field(None, pattern="^(hoatdong|khoa)$")
    malop: str | None = None
    makhoa: str | None = None


class UserStatusUpdate(BaseModel):
    trangthai: str = Field(..., pattern="^(hoatdong|khoa)$")


class ResetPasswordBody(BaseModel):
    new_password: str = Field("123456", min_length=6)


class UserOut(BaseModel):
    manguoidung: str
    tennguoidung: str
    email: str
    quyen: str
    sdt: str | None = None
    url_anh: str | None = None
    trangthai: str
    malop: str | None = None
    tenlop: str | None = None
    makhoa: str | None = None
    tenkhoa: str | None = None
    ngaytao: datetime
    ngaycapnhat: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


# --- 3. HỌC KỲ & HỌC PHẦN ---
class HocKyCreate(BaseModel):
    mahocky: str = Field(..., min_length=1, max_length=20)
    tenhocky: str = Field(..., min_length=1, max_length=100)
    namhoc: str = Field(..., min_length=4, max_length=20)
    loaihk: str = Field(..., pattern="^(HK1|HK2|HK_He)$")
    ngaybatdau: date
    ngayketthuc: date


class HocKyUpdate(BaseModel):
    tenhocky: str | None = Field(None, min_length=1, max_length=100)
    namhoc: str | None = Field(None, min_length=4, max_length=20)
    loaihk: str | None = Field(None, pattern="^(HK1|HK2|HK_He)$")
    ngaybatdau: date | None = None
    ngayketthuc: date | None = None


class HocKyOut(BaseModel):
    mahocky: str
    tenhocky: str
    namhoc: str
    loaihk: str
    ngaybatdau: date
    ngayketthuc: date
    sohocphan: int = 0

    model_config = ConfigDict(from_attributes=True)


class HocPhanCreate(BaseModel):
    mahocphan: str = Field(..., min_length=1, max_length=30)
    tenhocphan: str = Field(..., min_length=1, max_length=200)
    mota: str | None = None
    makhoa: str = Field(..., min_length=1, max_length=20)
    mahocky: str = Field(..., min_length=1, max_length=20)
    magiangvien: str = Field(..., min_length=1, max_length=20)


class HocPhanUpdate(BaseModel):
    tenhocphan: str | None = Field(None, min_length=1, max_length=200)
    mota: str | None = None
    makhoa: str | None = None
    mahocky: str | None = None
    magiangvien: str | None = None


class HocPhanOut(BaseModel):
    mahocphan: str
    tenhocphan: str
    mota: str | None = None
    lop: str
    makhoa: str
    tenkhoa: str | None = None
    mahocky: str
    tenhocky: str | None = None
    namhoc: str | None = None
    magiangvien: str
    tengiangvien: str | None = None
    siso: int = 0
    sophieu_danop: int = 0

    model_config = ConfigDict(from_attributes=True)


# --- 4. IMPORT EXCEL / ĐĂNG KÝ HỌC PHẦN ---
class ImportErrorItem(BaseModel):
    row: int
    reason: str
    data: dict[str, str] = Field(default_factory=dict)


class ImportReportOut(BaseModel):
    total_rows: int
    imported_count: int
    skipped_count: int
    errors: list[ImportErrorItem] = Field(default_factory=list)


class EnrollmentOut(BaseModel):
    masv: str
    tensv: str
    malop: str | None = None
    mahocphan: str
    tenhocphan: str
    lop: str
    mahocky: str
    tenhocky: str
    namhoc: str
    magiangvien: str
    tengiangvien: str


class EnrollmentPreviewRow(BaseModel):
    row: int
    mahocphan: str
    masv: str
    status: str  # 'valid' | 'duplicate' | 'error'
    message: str
    tensv: str | None = None
    tenhocphan: str | None = None
    tenhocky: str | None = None
    tengiangvien: str | None = None


class EnrollmentPreviewOut(BaseModel):
    total_rows: int
    valid_count: int
    duplicate_count: int
    error_count: int
    rows: list[EnrollmentPreviewRow]


# --- 5. BỘ CÂU HỎI & CÂU HỎI ---
class BoCauHoiCreate(BaseModel):
    tenboch: str = Field(..., min_length=1, max_length=200)
    mota: str | None = None


class BoCauHoiUpdate(BaseModel):
    tenboch: str | None = Field(None, min_length=1, max_length=200)
    mota: str | None = None


class BoCauHoiOut(BaseModel):
    maboch: int
    tenboch: str
    mota: str | None = None
    ngaytao: datetime
    socauhoi: int = 0

    model_config = ConfigDict(from_attributes=True)


class CauHoiCreate(BaseModel):
    phan: str = Field(..., min_length=1, max_length=150)
    nhomch: str | None = Field(None, max_length=200)
    kyhieuch: str = Field(..., min_length=1, max_length=20)
    noidungch: str = Field(..., min_length=1)
    loaich: str = Field(..., pattern="^(dongy|thoiluong|tuluan)$")
    batbuoc: bool = True
    thutuch: int = Field(..., ge=1)


class CauHoiUpdate(BaseModel):
    phan: str | None = Field(None, min_length=1, max_length=150)
    nhomch: str | None = Field(None, max_length=200)
    kyhieuch: str | None = Field(None, min_length=1, max_length=20)
    noidungch: str | None = Field(None, min_length=1)
    loaich: str | None = Field(None, pattern="^(dongy|thoiluong|tuluan)$")
    batbuoc: bool | None = None
    thutuch: int | None = Field(None, ge=1)


class CauHoiOut(BaseModel):
    macauhoi: int
    maboch: int
    phan: str
    nhomch: str | None = None
    kyhieuch: str
    noidungch: str
    loaich: str
    batbuoc: bool
    thutuch: int

    model_config = ConfigDict(from_attributes=True)


# --- 6. ĐỢT KHẢO SÁT ---
class DotKhaoSatCreate(BaseModel):
    tendotks: str = Field(..., min_length=1, max_length=200)
    mota: str | None = None
    tgbatdau: datetime
    tgketthuc: datetime
    trangthai: str = Field("nhap", pattern="^(nhap|lenlich|dangmo|dadong)$")
    mahocky: str
    maboch: int


class DotKhaoSatUpdate(BaseModel):
    tendotks: str | None = Field(None, min_length=1, max_length=200)
    mota: str | None = None
    tgbatdau: datetime | None = None
    tgketthuc: datetime | None = None
    trangthai: str | None = Field(None, pattern="^(nhap|lenlich|dangmo|dadong)$")
    mahocky: str | None = None
    maboch: int | None = None


class DotKhaoSatStatusUpdate(BaseModel):
    trangthai: str = Field(..., pattern="^(nhap|lenlich|dangmo|dadong)$")


class DotKhaoSatOut(BaseModel):
    madotks: int
    tendotks: str
    mota: str | None = None
    tgbatdau: datetime
    tgketthuc: datetime
    trangthai: str
    thoidiemtao: datetime
    mahocky: str
    tenhocky: str | None = None
    namhoc: str | None = None
    maboch: int
    tenboch: str | None = None
    socauhoi: int = 0
    sohocphan_apdung: int = 0
    tong_luot_dangky: int = 0
    sophieu_danop: int = 0
    sophieu_nhap: int = 0
    tyle_hoanthanh: float = 0.0

    model_config = ConfigDict(from_attributes=True)


class DotKhaoSatCoursePreview(BaseModel):
    mahocphan: str
    tenhocphan: str
    lop: str
    tenkhoa: str
    tengiangvien: str
    siso: int


# --- 7. THÔNG BÁO & HỖ TRỢ ---
class ThongBaoCreate(BaseModel):
    tieudetb: str = Field(..., min_length=1, max_length=200)
    noidungtb: str = Field(..., min_length=1)
    doituongnhan: str = Field("tatca", pattern="^(tatca|sinhvien|giangvien|canhan)$")
    trangthai: str = Field("hienthi", pattern="^(hienthi|an)$")
    manguoinhan: str | None = None


class ThongBaoUpdate(BaseModel):
    tieudetb: str | None = Field(None, min_length=1, max_length=200)
    noidungtb: str | None = Field(None, min_length=1)
    doituongnhan: str | None = Field(None, pattern="^(tatca|sinhvien|giangvien|canhan)$")
    trangthai: str | None = Field(None, pattern="^(hienthi|an)$")
    manguoinhan: str | None = None


class ThongBaoStatusUpdate(BaseModel):
    trangthai: str = Field(..., pattern="^(hienthi|an)$")


class ThongBaoOut(BaseModel):
    matb: int
    tieudetb: str
    noidungtb: str
    thoidiemtb: datetime
    doituongnhan: str
    trangthai: str
    nguoitao: str
    ten_nguoitao: str | None = None
    manguoinhan: str | None = None
    ten_nguoinhan: str | None = None


class YeuCauReplyUpdate(BaseModel):
    trangthaixuly: str = Field(..., pattern="^(cho_xu_ly|dang_xu_ly|da_xu_ly)$")
    noidungphanhoi: str | None = None


class YeuCauAdminOut(BaseModel):
    mayc: int
    loaiyc: str
    tieudeyc: str
    noidungyc: str
    thoidiemyc: datetime
    trangthaixuly: str
    thoidiemxuly: datetime | None = None
    noidungphanhoi: str | None = None
    masv: str
    tensv: str | None = None
    email_sv: str | None = None
    sdt_sv: str | None = None
    malop_sv: str | None = None
    tenkhoa_sv: str | None = None
    maadmin: str | None = None
    ten_admin: str | None = None


# --- 8. DASHBOARD & PHÂN TÍCH KẾT QUẢ ---
class AdminDashboardOut(BaseModel):
    tong_sinhvien: int
    tong_giangvien: int
    tong_hocphan: int
    tong_dotkhaosat: int
    dot_dangmo: int
    tong_phieu_danop: int
    tong_dangky: int
    tyle_thamgia: float
    tong_phanhoi_chua_nlp: int
    yeucau_choxuly: int
    phanbo_camxuc: list[SentimentStat]
    dot_gan_nhat: list[DotKhaoSatOut]


class LecturerSummaryRow(BaseModel):
    magiangvien: str
    tengiangvien: str
    tenkhoa: str
    sohocphan: int
    sophieu_danop: int
    tong_siso: int
    diem_tb: float | None = None
    tyle_tieucuc: float


class CourseSummaryRow(BaseModel):
    mahocphan: str
    tenhocphan: str
    lop: str
    tenkhoa: str
    mahocky: str
    tenhocky: str
    namhoc: str
    magiangvien: str
    tengiangvien: str
    sophieu_danop: int
    siso: int
    diem_tb: float | None = None
    tyle_tieucuc: float


class CourseDetailMeta(BaseModel):
    mahocphan: str
    tenhocphan: str
    lop: str
    tenkhoa: str
    tenhocky: str
    namhoc: str
    magiangvien: str
    tengiangvien: str
    mota: str | None = None


class AdminResultsOverviewOut(BaseModel):
    madotks: int | None = None
    makhoa: str | None = None
    mahocky: str | None = None
    magiangvien: str | None = None
    mahocphan: str | None = None
    tong_phieu: int
    so_phieu_nhap: int = 0
    tong_siso: int
    tyle_thamgia: float
    diem_tb_chung: float | None = None
    tong_nhanxet_vanban: int
    da_phantich_nlp: int
    so_phieu_chua_nlp: int
    so_phieu_loi_nlp: int = 0
    nhom_tieuchi: list[AspectGroupScore]
    khoiluong_hoctap: list[WorkloadQuestionStat]
    phanbo_camxuc: list[SentimentStat]
    chude_camxuc: list[TopicSentimentStat]
    bang_giangvien: list[LecturerSummaryRow] = Field(default_factory=list)
    bang_hocphan: list[CourseSummaryRow] = Field(default_factory=list)
    chitiet_hocphan: CourseDetailMeta | None = None


class AdminAiRecommendRequest(BaseModel):
    madotks: int | None = None
    makhoa: str | None = None
    mahocky: str | None = None
    magiangvien: str | None = None
    mahocphan: str | None = None
