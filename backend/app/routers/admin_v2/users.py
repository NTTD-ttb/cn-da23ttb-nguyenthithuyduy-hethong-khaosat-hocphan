"""Router Quản lý Người dùng (CRUD + Import Excel/CSV) — Admin v2."""

from datetime import datetime
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import Khoa, Lop, NguoiDung
from app.schemas.admin_v2 import (
    ImportErrorItem,
    ImportReportOut,
    ResetPasswordBody,
    UserCreate,
    UserOut,
    UserStatusUpdate,
    UserUpdate,
)
from app.utils.excel_v2 import build_xlsx_template, parse_spreadsheet, pick_col
from app.utils.security import hash_password

router = APIRouter(prefix="/admin/users", tags=["Admin - Quản lý Người dùng"])


def _to_user_out(u: NguoiDung, lop_map: dict[str, str], khoa_map: dict[str, str]) -> UserOut:
    return UserOut(
        manguoidung=u.manguoidung,
        tennguoidung=u.tennguoidung,
        email=u.email,
        quyen=u.quyen,
        sdt=u.sdt,
        url_anh=u.url_anh,
        trangthai=u.trangthai,
        malop=u.malop,
        tenlop=lop_map.get(u.malop) if u.malop else None,
        makhoa=u.makhoa,
        tenkhoa=khoa_map.get(u.makhoa) if u.makhoa else None,
        ngaytao=u.ngaytao,
        ngaycapnhat=u.ngaycapnhat,
    )


def _normalize_org_fields(
    db: Session,
    quyen: str,
    malop: str | None,
    makhoa: str | None,
) -> tuple[str | None, str | None]:
    """Chuẩn hóa malop/makhoa theo quyen khớp CSDL `nguoidung`."""
    malop = malop.strip() if isinstance(malop, str) and malop.strip() else None
    makhoa = makhoa.strip() if isinstance(makhoa, str) and makhoa.strip() else None

    if quyen == "quantrivien":
        return None, None
    if quyen == "giangvien":
        if makhoa and not db.get(Khoa, makhoa):
            raise HTTPException(status_code=400, detail=f"Khoa '{makhoa}' không tồn tại.")
        return None, makhoa

    # sinhvien
    if malop:
        lop_obj = db.get(Lop, malop)
        if not lop_obj:
            raise HTTPException(status_code=400, detail=f"Lớp '{malop}' không tồn tại.")
        if not makhoa:
            makhoa = lop_obj.makhoa
    if makhoa and not db.get(Khoa, makhoa):
        raise HTTPException(status_code=400, detail=f"Khoa '{makhoa}' không tồn tại.")
    return malop, makhoa


@router.get("", response_model=list[UserOut])
def list_users(
    quyen: str | None = Query(None),
    makhoa: str | None = Query(None),
    malop: str | None = Query(None),
    trangthai: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    q = db.query(NguoiDung)
    if quyen:
        q = q.filter(NguoiDung.quyen == quyen)
    if makhoa:
        q = q.filter(NguoiDung.makhoa == makhoa)
    if malop:
        q = q.filter(NguoiDung.malop == malop)
    if trangthai:
        q = q.filter(NguoiDung.trangthai == trangthai)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter(
            or_(
                NguoiDung.manguoidung.ilike(p),
                NguoiDung.tennguoidung.ilike(p),
                NguoiDung.email.ilike(p),
            )
        )
    users = q.order_by(NguoiDung.ngaytao.desc(), NguoiDung.manguoidung).all()
    lop_map = {l.malop: l.tenlop for l in db.query(Lop).all()}
    khoa_map = {k.makhoa: k.tenkhoa for k in db.query(Khoa).all()}
    return [_to_user_out(u, lop_map, khoa_map) for u in users]


ROLE_IMPORT_ALIASES = {
    "sinhvien": "sinhvien",
    "sinh viên": "sinhvien",
    "sv": "sinhvien",
    "giangvien": "giangvien",
    "giảng viên": "giangvien",
    "gv": "giangvien",
    "quantrivien": "quantrivien",
    "quản trị viên": "quantrivien",
    "admin": "quantrivien",
}


@router.get("/import-template")
def download_users_template(_: NguoiDung = Depends(require_quantrivien)):
    headers = [
        "Mã người dùng",
        "Họ và tên",
        "Email",
        "Mật khẩu",
        "Vai trò",
        "Số điện thoại",
        "Mã lớp",
        "Mã khoa",
    ]
    samples = [
        ["110123090", "Nguyễn Văn An", "110123090@st.tvu.edu.vn", "123456", "Sinh viên", "0909000111", "DA23TTB", "CNTT"],
        ["GV003", "ThS. Lê Thị Hoa", "lthoa@tvu.edu.vn", "123456", "Giảng viên", "0909000222", "", "CNTT"],
    ]
    data = build_xlsx_template(headers, samples)
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="mau_import_nguoidung.xlsx"'},
    )


@router.post("/import", response_model=ImportReportOut)
async def import_users(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    content = await file.read()
    try:
        rows = parse_spreadsheet(content, file.filename or "")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    existing_ids = {r[0] for r in db.query(NguoiDung.manguoidung).all()}
    existing_emails = {r[0].lower() for r in db.query(NguoiDung.email).all()}
    valid_khoas = {r[0] for r in db.query(Khoa.makhoa).all()}
    valid_lops = {r[0] for r in db.query(Lop.malop).all()}
    default_pw_hash = hash_password("123456")

    imported = 0
    skipped = 0
    errors: list[ImportErrorItem] = []

    for idx, row in enumerate(rows, start=2):
        uid = pick_col(row, ["mã người dùng", "ma nguoi dung", "manguoidung", "mã sv", "mssv"]).strip()
        name = pick_col(row, ["họ và tên", "ho va ten", "tên người dùng", "ten nguoi dung", "tennguoidung", "họ tên"]).strip()
        email = pick_col(row, ["email", "địa chỉ email"]).strip()
        pw = pick_col(row, ["mật khẩu", "mat khau", "matkhau"]).strip()
        raw_quyen = pick_col(row, ["vai trò", "vai tro", "quyền", "quyen"]).strip().lower()
        quyen = ROLE_IMPORT_ALIASES.get(raw_quyen, raw_quyen)
        sdt = pick_col(row, ["số điện thoại", "so dien thoai", "sdt", "điện thoại"]).strip() or None
        malop = pick_col(row, ["mã lớp", "ma lop", "malop", "lớp"]).strip() or None
        makhoa = pick_col(row, ["mã khoa", "ma khoa", "makhoa", "khoa"]).strip() or None

        if not uid or not name or not email or not quyen:
            errors.append(
                ImportErrorItem(
                    row=idx,
                    reason="Thiếu Mã người dùng, Họ và tên, Email hoặc Vai trò.",
                    data=row,
                )
            )
            continue
        if quyen not in ("sinhvien", "giangvien", "quantrivien"):
            errors.append(
                ImportErrorItem(
                    row=idx,
                    reason=f"Vai trò '{raw_quyen}' không hợp lệ (Sinh viên / Giảng viên / Quản trị viên).",
                    data=row,
                )
            )
            continue
        if uid in existing_ids or email.lower() in existing_emails:
            skipped += 1
            errors.append(ImportErrorItem(row=idx, reason="Trùng mã người dùng hoặc email đã tồn tại.", data=row))
            continue
        if malop and malop not in valid_lops:
            errors.append(ImportErrorItem(row=idx, reason=f"Mã lớp '{malop}' chưa tồn tại.", data=row))
            continue
        if makhoa and makhoa not in valid_khoas:
            errors.append(ImportErrorItem(row=idx, reason=f"Mã khoa '{makhoa}' chưa tồn tại.", data=row))
            continue

        pw_hash = hash_password(pw) if pw else default_pw_hash
        db.add(
            NguoiDung(
                manguoidung=uid,
                tennguoidung=name,
                email=email,
                matkhau=pw_hash,
                quyen=quyen,
                sdt=sdt,
                trangthai="hoatdong",
                malop=malop,
                makhoa=makhoa,
            )
        )
        existing_ids.add(uid)
        existing_emails.add(email.lower())
        imported += 1

    db.commit()
    return ImportReportOut(total_rows=len(rows), imported_count=imported, skipped_count=skipped, errors=errors)


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    body: UserCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    uid = body.manguoidung.strip()
    if db.get(NguoiDung, uid):
        raise HTTPException(status_code=400, detail=f"Mã người dùng '{uid}' đã tồn tại.")
    if db.query(NguoiDung).filter(NguoiDung.email == body.email.strip()).first():
        raise HTTPException(status_code=400, detail="Email đã tồn tại trên hệ thống.")
    malop, makhoa = _normalize_org_fields(db, body.quyen, body.malop, body.makhoa)

    u = NguoiDung(
        manguoidung=uid,
        tennguoidung=body.tennguoidung.strip(),
        email=body.email.strip(),
        matkhau=hash_password(body.matkhau),
        quyen=body.quyen,
        sdt=body.sdt.strip() if body.sdt else None,
        trangthai=body.trangthai,
        malop=malop,
        makhoa=makhoa,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    lop_map = {l.malop: l.tenlop for l in db.query(Lop).all()}
    khoa_map = {k.makhoa: k.tenkhoa for k in db.query(Khoa).all()}
    return _to_user_out(u, lop_map, khoa_map)


@router.put("/{manguoidung}", response_model=UserOut)
def update_user(
    manguoidung: str,
    body: UserUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    u = db.get(NguoiDung, manguoidung)
    if not u:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng.")
    if body.email is not None:
        new_email = body.email.strip()
        dup = db.query(NguoiDung).filter(NguoiDung.email == new_email, NguoiDung.manguoidung != manguoidung).first()
        if dup:
            raise HTTPException(status_code=400, detail="Email đã được sử dụng bởi tài khoản khác.")
        u.email = new_email
    if body.tennguoidung is not None:
        u.tennguoidung = body.tennguoidung.strip()
    if body.quyen is not None:
        u.quyen = body.quyen
    if body.sdt is not None:
        u.sdt = body.sdt.strip() or None
    if body.trangthai is not None:
        u.trangthai = body.trangthai

    raw_malop = body.malop if body.malop is not None else u.malop
    raw_makhoa = body.makhoa if body.makhoa is not None else u.makhoa
    u.malop, u.makhoa = _normalize_org_fields(db, u.quyen, raw_malop, raw_makhoa)

    u.ngaycapnhat = datetime.now()
    db.commit()
    db.refresh(u)
    lop_map = {l.malop: l.tenlop for l in db.query(Lop).all()}
    khoa_map = {k.makhoa: k.tenkhoa for k in db.query(Khoa).all()}
    return _to_user_out(u, lop_map, khoa_map)


@router.patch("/{manguoidung}/status", response_model=UserOut)
def update_user_status(
    manguoidung: str,
    body: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_quantrivien),
):
    if manguoidung == current_user.manguoidung and body.trangthai == "khoa":
        raise HTTPException(status_code=400, detail="Không thể tự khóa tài khoản đang đăng nhập.")
    u = db.get(NguoiDung, manguoidung)
    if not u:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng.")
    u.trangthai = body.trangthai
    u.ngaycapnhat = datetime.now()
    db.commit()
    db.refresh(u)
    lop_map = {l.malop: l.tenlop for l in db.query(Lop).all()}
    khoa_map = {k.makhoa: k.tenkhoa for k in db.query(Khoa).all()}
    return _to_user_out(u, lop_map, khoa_map)


@router.patch("/{manguoidung}/reset-password")
def reset_password(
    manguoidung: str,
    body: ResetPasswordBody,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    u = db.get(NguoiDung, manguoidung)
    if not u:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng.")
    u.matkhau = hash_password(body.new_password)
    u.ngaycapnhat = datetime.now()
    db.commit()
    return {"message": f"Đã đặt lại mật khẩu cho {manguoidung}."}


@router.delete("/{manguoidung}")
def delete_user(
    manguoidung: str,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_quantrivien),
):
    if manguoidung == current_user.manguoidung:
        raise HTTPException(status_code=400, detail="Không thể tự xóa tài khoản đang đăng nhập.")
    u = db.get(NguoiDung, manguoidung)
    if not u:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng.")
    try:
        db.delete(u)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa người dùng vì đang có dữ liệu học phần, phản hồi hoặc thông báo liên kết.",
        )
    return {"message": f"Đã xóa người dùng {manguoidung}."}
