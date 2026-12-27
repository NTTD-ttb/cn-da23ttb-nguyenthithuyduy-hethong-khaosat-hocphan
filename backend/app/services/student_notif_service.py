"""Nghiệp vụ Xem Thông báo của Sinh viên (CSDL mới db_khaosathocphan)."""

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.models.v2 import ThongBao
from app.schemas.notification import StudentNotificationResponse


def get_student_notifications(
    db: Session,
    manguoidung: str,
    skip: int = 0,
    limit: int = 50,
) -> list[StudentNotificationResponse]:
    """Lấy danh sách thông báo hiển thị cho sinh viên (tatca, sinhvien, hoặc cá nhân)."""
    rows = (
        db.query(ThongBao)
        .filter(
            ThongBao.trangthai == "hienthi",
            or_(
                ThongBao.doituongnhan.in_(["tatca", "sinhvien"]),
                and_(
                    ThongBao.doituongnhan == "canhan",
                    ThongBao.manguoinhan == manguoidung,
                ),
            ),
        )
        .order_by(ThongBao.thoidiemtb.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [StudentNotificationResponse.model_validate(n) for n in rows]
