"""Nghiệp vụ Yêu cầu hỗ trợ của Sinh viên (CSDL mới db_khaosathocphan)."""

from sqlalchemy.orm import Session

from app.models.v2 import YeuCauHoTro
from app.schemas.student_contact import StudentContactCreate, StudentContactResponse


def create_contact_request(
    db: Session,
    masv: str,
    data: StudentContactCreate,
) -> StudentContactResponse:
    """Lưu yêu cầu hỗ trợ mới từ sinh viên."""
    yc = YeuCauHoTro(
        masv=masv,
        loaiyc=data.loaiyc.strip(),
        tieudeyc=data.tieudeyc.strip(),
        noidungyc=data.noidungyc.strip(),
        trangthaixuly="cho_xu_ly",
    )
    db.add(yc)
    db.commit()
    db.refresh(yc)
    return StudentContactResponse.model_validate(yc)


def get_my_contact_requests(
    db: Session,
    masv: str,
    skip: int = 0,
    limit: int = 50,
) -> list[StudentContactResponse]:
    """Lấy danh sách yêu cầu hỗ trợ do chính sinh viên gửi."""
    rows = (
        db.query(YeuCauHoTro)
        .filter(YeuCauHoTro.masv == masv)
        .order_by(YeuCauHoTro.thoidiemyc.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [StudentContactResponse.model_validate(r) for r in rows]
