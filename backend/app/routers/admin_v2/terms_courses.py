"""Router Quản lý Học kỳ & Học phần (Học phần hỗ trợ Import Excel/CSV theo Học kỳ) — Admin v2."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import DangKyHocPhan, HocKy, HocPhan, Khoa, Lop, NguoiDung, PhanHoi
from app.schemas.admin_v2 import (
    HocKyCreate,
    HocKyOut,
    HocKyUpdate,
    HocPhanCreate,
    HocPhanOut,
    HocPhanUpdate,
    ImportErrorItem,
    ImportReportOut,
)
from app.services.lecturer_service import extract_class_code
from app.utils.excel_v2 import build_xlsx_template, parse_spreadsheet, pick_col

router = APIRouter(prefix="/admin", tags=["Admin - Học kỳ & Học phần"])


# --- HỌC KỲ ---
@router.get("/hocky", response_model=list[HocKyOut])
def list_hocky(
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    rows = db.query(HocKy).order_by(HocKy.ngaybatdau.desc()).all()
    hp_counts = dict(db.query(HocPhan.mahocky, func.count(HocPhan.mahocphan)).group_by(HocPhan.mahocky).all())
    return [
        HocKyOut(
            mahocky=h.mahocky,
            tenhocky=h.tenhocky,
            namhoc=h.namhoc,
            loaihk=h.loaihk,
            ngaybatdau=h.ngaybatdau,
            ngayketthuc=h.ngayketthuc,
            sohocphan=int(hp_counts.get(h.mahocky, 0)),
        )
        for h in rows
    ]


@router.post("/hocky", response_model=HocKyOut, status_code=status.HTTP_201_CREATED)
def create_hocky(
    body: HocKyCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    if body.ngayketthuc <= body.ngaybatdau:
        raise HTTPException(status_code=400, detail="Ngày kết thúc phải sau ngày bắt đầu.")
    code = body.mahocky.strip()
    if db.get(HocKy, code):
        raise HTTPException(status_code=400, detail=f"Mã học kỳ '{code}' đã tồn tại.")
    h = HocKy(
        mahocky=code,
        tenhocky=body.tenhocky.strip(),
        namhoc=body.namhoc.strip(),
        loaihk=body.loaihk,
        ngaybatdau=body.ngaybatdau,
        ngayketthuc=body.ngayketthuc,
    )
    db.add(h)
    db.commit()
    db.refresh(h)
    return HocKyOut(
        mahocky=h.mahocky,
        tenhocky=h.tenhocky,
        namhoc=h.namhoc,
        loaihk=h.loaihk,
        ngaybatdau=h.ngaybatdau,
        ngayketthuc=h.ngayketthuc,
        sohocphan=0,
    )


@router.put("/hocky/{mahocky}", response_model=HocKyOut)
def update_hocky(
    mahocky: str,
    body: HocKyUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    h = db.get(HocKy, mahocky)
    if not h:
        raise HTTPException(status_code=404, detail="Không tìm thấy học kỳ.")
    new_start = body.ngaybatdau or h.ngaybatdau
    new_end = body.ngayketthuc or h.ngayketthuc
    if new_end <= new_start:
        raise HTTPException(status_code=400, detail="Ngày kết thúc phải sau ngày bắt đầu.")
    if body.tenhocky is not None:
        h.tenhocky = body.tenhocky.strip()
    if body.namhoc is not None:
        h.namhoc = body.namhoc.strip()
    if body.loaihk is not None:
        h.loaihk = body.loaihk
    h.ngaybatdau = new_start
    h.ngayketthuc = new_end
    db.commit()
    db.refresh(h)
    return HocKyOut(
        mahocky=h.mahocky,
        tenhocky=h.tenhocky,
        namhoc=h.namhoc,
        loaihk=h.loaihk,
        ngaybatdau=h.ngaybatdau,
        ngayketthuc=h.ngayketthuc,
        sohocphan=0,
    )


@router.delete("/hocky/{mahocky}")
def delete_hocky(
    mahocky: str,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    h = db.get(HocKy, mahocky)
    if not h:
        raise HTTPException(status_code=404, detail="Không tìm thấy học kỳ.")
    try:
        db.delete(h)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa học kỳ vì đang có học phần hoặc đợt khảo sát liên kết.",
        )
    return {"message": f"Đã xóa học kỳ {mahocky}."}


# --- HỌC PHẦN ---
@router.get("/hocphan", response_model=list[HocPhanOut])
def list_hocphan(
    mahocky: str | None = Query(None),
    makhoa: str | None = Query(None),
    magiangvien: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    known_lops = {r.malop: r.tenlop for r in db.query(Lop).all()}
    q = (
        db.query(HocPhan, Khoa.tenkhoa, HocKy.tenhocky, HocKy.namhoc, NguoiDung.tennguoidung)
        .join(Khoa, HocPhan.makhoa == Khoa.makhoa)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .join(NguoiDung, HocPhan.magiangvien == NguoiDung.manguoidung)
    )
    if mahocky:
        q = q.filter(HocPhan.mahocky == mahocky)
    if makhoa:
        q = q.filter(HocPhan.makhoa == makhoa)
    if magiangvien:
        q = q.filter(HocPhan.magiangvien == magiangvien)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter(or_(HocPhan.mahocphan.ilike(p), HocPhan.tenhocphan.ilike(p)))
    rows = q.order_by(HocKy.ngaybatdau.desc(), HocPhan.mahocphan).all()

    siso_map = dict(db.query(DangKyHocPhan.mahocphan, func.count(DangKyHocPhan.masv)).group_by(DangKyHocPhan.mahocphan).all())
    phieu_map = dict(
        db.query(PhanHoi.mahocphan, func.count(PhanHoi.maphanhoi))
        .filter(PhanHoi.trangthaiphieu == "da_gui")
        .group_by(PhanHoi.mahocphan)
        .all()
    )

    out = []
    for hp, tenkhoa, tenhk, namhoc, tengv in rows:
        lop_code, _ = extract_class_code(hp.mahocphan, known_lops)
        out.append(
            HocPhanOut(
                mahocphan=hp.mahocphan,
                tenhocphan=hp.tenhocphan,
                mota=hp.mota,
                lop=lop_code,
                makhoa=hp.makhoa,
                tenkhoa=tenkhoa,
                mahocky=hp.mahocky,
                tenhocky=tenhk,
                namhoc=namhoc,
                magiangvien=hp.magiangvien,
                tengiangvien=tengv,
                siso=int(siso_map.get(hp.mahocphan, 0)),
                sophieu_danop=int(phieu_map.get(hp.mahocphan, 0)),
            )
        )
    return out


@router.get("/hocphan/import-template")
def download_hocphan_template(_: NguoiDung = Depends(require_quantrivien)):
    headers = ["Mã học phần", "Tên học phần", "Mã khoa", "Mã giảng viên", "Mô tả"]
    samples = [
        ["DA23TTB_12627_01", "Cơ sở dữ liệu nâng cao", "CNTT", "GV001", "Học phần chuyên ngành CNTT"],
        ["DA23TTD_12627_02", "Lập trình Python", "CNTT", "GV002", ""],
    ]
    data = build_xlsx_template(headers, samples)
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="mau_import_hocphan.xlsx"'},
    )


@router.post("/hocphan/import", response_model=ImportReportOut)
async def import_hocphan(
    mahocky: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    if not db.get(HocKy, mahocky):
        raise HTTPException(status_code=400, detail=f"Học kỳ '{mahocky}' không tồn tại.")

    content = await file.read()
    try:
        rows = parse_spreadsheet(content, file.filename or "")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    existing_hps = {r[0] for r in db.query(HocPhan.mahocphan).all()}
    valid_khoas = {r[0] for r in db.query(Khoa.makhoa).all()}
    valid_gvs = {
        r[0] for r in db.query(NguoiDung.manguoidung).filter(NguoiDung.quyen == "giangvien").all()
    }

    imported = 0
    skipped = 0
    errors: list[ImportErrorItem] = []

    for idx, row in enumerate(rows, start=2):
        code = pick_col(row, ["mã học phần", "ma hoc phan", "mahocphan"]).strip()
        name = pick_col(row, ["tên học phần", "ten hoc phan", "tenhocphan"]).strip()
        makhoa = pick_col(row, ["mã khoa", "ma khoa", "makhoa", "khoa"]).strip()
        magv = pick_col(row, ["mã giảng viên", "ma giang vien", "magiangvien", "giảng viên"]).strip()
        mota = pick_col(row, ["mô tả", "mo ta", "mota"]).strip() or None

        if not code or not name or not makhoa or not magv:
            errors.append(
                ImportErrorItem(
                    row=idx,
                    reason="Thiếu Mã học phần, Tên học phần, Mã khoa hoặc Mã giảng viên.",
                    data=row,
                )
            )
            continue
        if code in existing_hps:
            skipped += 1
            errors.append(ImportErrorItem(row=idx, reason=f"Mã học phần '{code}' đã tồn tại.", data=row))
            continue
        if makhoa not in valid_khoas:
            errors.append(ImportErrorItem(row=idx, reason=f"Khoa '{makhoa}' không tồn tại.", data=row))
            continue
        if magv not in valid_gvs:
            errors.append(ImportErrorItem(row=idx, reason=f"Giảng viên '{magv}' không tồn tại hoặc không có quyền giangvien.", data=row))
            continue

        db.add(
            HocPhan(
                mahocphan=code,
                tenhocphan=name,
                mota=mota,
                makhoa=makhoa,
                mahocky=mahocky,
                magiangvien=magv,
            )
        )
        existing_hps.add(code)
        imported += 1

    db.commit()
    return ImportReportOut(total_rows=len(rows), imported_count=imported, skipped_count=skipped, errors=errors)


@router.post("/hocphan", response_model=HocPhanOut, status_code=status.HTTP_201_CREATED)
def create_hocphan(
    body: HocPhanCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    code = body.mahocphan.strip()
    if db.get(HocPhan, code):
        raise HTTPException(status_code=400, detail=f"Mã học phần '{code}' đã tồn tại.")
    khoa = db.get(Khoa, body.makhoa)
    if not khoa:
        raise HTTPException(status_code=400, detail=f"Khoa '{body.makhoa}' không tồn tại.")
    hk = db.get(HocKy, body.mahocky)
    if not hk:
        raise HTTPException(status_code=400, detail=f"Học kỳ '{body.mahocky}' không tồn tại.")
    gv = db.get(NguoiDung, body.magiangvien)
    if not gv or gv.quyen != "giangvien":
        raise HTTPException(status_code=400, detail="Giảng viên không tồn tại hoặc không đúng quyền.")

    hp = HocPhan(
        mahocphan=code,
        tenhocphan=body.tenhocphan.strip(),
        mota=body.mota,
        makhoa=body.makhoa,
        mahocky=body.mahocky,
        magiangvien=body.magiangvien,
    )
    db.add(hp)
    db.commit()
    db.refresh(hp)
    known_lops = {r.malop: r.tenlop for r in db.query(Lop).all()}
    lop_code, _ = extract_class_code(hp.mahocphan, known_lops)
    return HocPhanOut(
        mahocphan=hp.mahocphan,
        tenhocphan=hp.tenhocphan,
        mota=hp.mota,
        lop=lop_code,
        makhoa=hp.makhoa,
        tenkhoa=khoa.tenkhoa,
        mahocky=hp.mahocky,
        tenhocky=hk.tenhocky,
        namhoc=hk.namhoc,
        magiangvien=hp.magiangvien,
        tengiangvien=gv.tennguoidung,
    )


@router.put("/hocphan/{mahocphan}", response_model=HocPhanOut)
def update_hocphan(
    mahocphan: str,
    body: HocPhanUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    hp = db.get(HocPhan, mahocphan)
    if not hp:
        raise HTTPException(status_code=404, detail="Không tìm thấy học phần.")
    if body.tenhocphan is not None:
        hp.tenhocphan = body.tenhocphan.strip()
    if body.mota is not None:
        hp.mota = body.mota
    if body.makhoa is not None:
        if not db.get(Khoa, body.makhoa):
            raise HTTPException(status_code=400, detail="Khoa không tồn tại.")
        hp.makhoa = body.makhoa
    if body.mahocky is not None:
        if not db.get(HocKy, body.mahocky):
            raise HTTPException(status_code=400, detail="Học kỳ không tồn tại.")
        hp.mahocky = body.mahocky
    if body.magiangvien is not None:
        gv = db.get(NguoiDung, body.magiangvien)
        if not gv or gv.quyen != "giangvien":
            raise HTTPException(status_code=400, detail="Giảng viên không hợp lệ.")
        hp.magiangvien = body.magiangvien
    db.commit()
    db.refresh(hp)
    khoa = db.get(Khoa, hp.makhoa)
    hk = db.get(HocKy, hp.mahocky)
    gv = db.get(NguoiDung, hp.magiangvien)
    known_lops = {r.malop: r.tenlop for r in db.query(Lop).all()}
    lop_code, _ = extract_class_code(hp.mahocphan, known_lops)
    return HocPhanOut(
        mahocphan=hp.mahocphan,
        tenhocphan=hp.tenhocphan,
        mota=hp.mota,
        lop=lop_code,
        makhoa=hp.makhoa,
        tenkhoa=khoa.tenkhoa if khoa else None,
        mahocky=hp.mahocky,
        tenhocky=hk.tenhocky if hk else None,
        namhoc=hk.namhoc if hk else None,
        magiangvien=hp.magiangvien,
        tengiangvien=gv.tennguoidung if gv else None,
    )


@router.delete("/hocphan/{mahocphan}")
def delete_hocphan(
    mahocphan: str,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    hp = db.get(HocPhan, mahocphan)
    if not hp:
        raise HTTPException(status_code=404, detail="Không tìm thấy học phần.")
    try:
        db.delete(hp)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa học phần vì đã có sinh viên phản hồi khảo sát.",
        )
    return {"message": f"Đã xóa học phần {mahocphan}."}
