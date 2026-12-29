"""Router Quản lý Dữ liệu Đăng ký học phần (Import 2 cột: mahocphan, masv) — Admin v2."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy import or_
from sqlalchemy.orm import Session, aliased

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import DangKyHocPhan, HocKy, HocPhan, Lop, NguoiDung
from app.schemas.admin_v2 import (
    EnrollmentOut,
    EnrollmentPreviewOut,
    EnrollmentPreviewRow,
    ImportErrorItem,
    ImportReportOut,
)
from app.services.lecturer_service import extract_class_code
from app.utils.excel_v2 import build_xlsx_template, parse_spreadsheet, pick_col

router = APIRouter(prefix="/admin/enrollments", tags=["Admin - Đăng ký học phần"])


def _extract_enrollment_pair(row: dict[str, str]) -> tuple[str, str]:
    mahp = pick_col(row, ["mã học phần", "ma hoc phan", "ma_hoc_phan", "mahocphan"]).strip()
    masv = pick_col(
        row,
        [
            "mã số sinh viên",
            "ma so sinh vien",
            "mã sinh viên",
            "ma sinh vien",
            "mssv",
            "masv",
            "ma_sv",
            "mã người dùng",
            "manguoidung",
        ],
    ).strip()
    return mahp, masv


@router.get("", response_model=list[EnrollmentOut])
def list_enrollments(
    mahocky: str | None = Query(None),
    mahocphan: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    SV = aliased(NguoiDung)
    GV = aliased(NguoiDung)
    known_lops = {r.malop: r.tenlop for r in db.query(Lop).all()}

    q = (
        db.query(
            DangKyHocPhan.masv,
            SV.tennguoidung.label("tensv"),
            SV.malop,
            HocPhan.mahocphan,
            HocPhan.tenhocphan,
            HocKy.mahocky,
            HocKy.tenhocky,
            HocKy.namhoc,
            HocPhan.magiangvien,
            GV.tennguoidung.label("tengiangvien"),
        )
        .join(SV, DangKyHocPhan.masv == SV.manguoidung)
        .join(HocPhan, DangKyHocPhan.mahocphan == HocPhan.mahocphan)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .join(GV, HocPhan.magiangvien == GV.manguoidung)
    )
    if mahocky:
        q = q.filter(HocPhan.mahocky == mahocky)
    if mahocphan:
        q = q.filter(DangKyHocPhan.mahocphan == mahocphan)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter(
            or_(
                DangKyHocPhan.masv.ilike(p),
                SV.tennguoidung.ilike(p),
                HocPhan.mahocphan.ilike(p),
                HocPhan.tenhocphan.ilike(p),
            )
        )
    rows = q.order_by(HocKy.ngaybatdau.desc(), HocPhan.mahocphan, DangKyHocPhan.masv).all()
    return [
        EnrollmentOut(
            masv=r.masv,
            tensv=r.tensv,
            malop=r.malop,
            mahocphan=r.mahocphan,
            tenhocphan=r.tenhocphan,
            lop=extract_class_code(r.mahocphan, known_lops)[0],
            mahocky=r.mahocky,
            tenhocky=r.tenhocky,
            namhoc=r.namhoc,
            magiangvien=r.magiangvien,
            tengiangvien=r.tengiangvien,
        )
        for r in rows
    ]


@router.get("/import-template")
def download_enrollment_template(_: NguoiDung = Depends(require_quantrivien)):
    headers = ["Mã học phần", "Mã số sinh viên"]
    samples = [
        ["XLA_DA23TTD", "110123081"],
        ["LTW_DA23TTB", "110123082"],
    ]
    data = build_xlsx_template(headers, samples)
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="mau_dangky_hocphan.xlsx"'},
    )


@router.post("/preview", response_model=EnrollmentPreviewOut)
async def preview_enrollment_import(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    content = await file.read()
    try:
        rows = parse_spreadsheet(content, file.filename or "")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    sv_map = {
        u.manguoidung: u.tennguoidung
        for u in db.query(NguoiDung).filter(NguoiDung.quyen == "sinhvien").all()
    }
    GV = aliased(NguoiDung)
    hp_rows = (
        db.query(HocPhan.mahocphan, HocPhan.tenhocphan, HocKy.tenhocky, HocKy.namhoc, GV.tennguoidung)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .join(GV, HocPhan.magiangvien == GV.manguoidung)
        .all()
    )
    hp_map = {r[0]: (r[1], f"{r[2]} ({r[3]})", r[4]) for r in hp_rows}
    existing = {(r.masv, r.mahocphan) for r in db.query(DangKyHocPhan).all()}
    seen_in_file: set[tuple[str, str]] = set()

    preview_rows: list[EnrollmentPreviewRow] = []
    valid_c = dup_c = err_c = 0

    for idx, raw in enumerate(rows, start=2):
        mahp, masv = _extract_enrollment_pair(raw)
        if not mahp or not masv:
            err_c += 1
            preview_rows.append(
                EnrollmentPreviewRow(
                    row=idx, mahocphan=mahp, masv=masv, status="error", message="Thiếu mã học phần hoặc MSSV."
                )
            )
            continue

        tensv = sv_map.get(masv)
        hp_info = hp_map.get(mahp)
        if not tensv:
            err_c += 1
            preview_rows.append(
                EnrollmentPreviewRow(
                    row=idx,
                    mahocphan=mahp,
                    masv=masv,
                    status="error",
                    message="MSSV không tồn tại hoặc không phải sinh viên.",
                    tenhocphan=hp_info[0] if hp_info else None,
                    tenhocky=hp_info[1] if hp_info else None,
                    tengiangvien=hp_info[2] if hp_info else None,
                )
            )
            continue
        if not hp_info:
            err_c += 1
            preview_rows.append(
                EnrollmentPreviewRow(
                    row=idx,
                    mahocphan=mahp,
                    masv=masv,
                    status="error",
                    message="Mã học phần chưa tồn tại trong hệ thống.",
                    tensv=tensv,
                )
            )
            continue
        pair = (masv, mahp)
        if pair in existing or pair in seen_in_file:
            dup_c += 1
            preview_rows.append(
                EnrollmentPreviewRow(
                    row=idx,
                    mahocphan=mahp,
                    masv=masv,
                    status="duplicate",
                    message="Sinh viên đã đăng ký học phần này (trùng).",
                    tensv=tensv,
                    tenhocphan=hp_info[0],
                    tenhocky=hp_info[1],
                    tengiangvien=hp_info[2],
                )
            )
            continue

        seen_in_file.add(pair)
        valid_c += 1
        preview_rows.append(
            EnrollmentPreviewRow(
                row=idx,
                mahocphan=mahp,
                masv=masv,
                status="valid",
                message="Hợp lệ — sẵn sàng nhập.",
                tensv=tensv,
                tenhocphan=hp_info[0],
                tenhocky=hp_info[1],
                tengiangvien=hp_info[2],
            )
        )

    return EnrollmentPreviewOut(
        total_rows=len(rows),
        valid_count=valid_c,
        duplicate_count=dup_c,
        error_count=err_c,
        rows=preview_rows,
    )


@router.post("/import", response_model=ImportReportOut)
async def import_enrollments(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    content = await file.read()
    try:
        rows = parse_spreadsheet(content, file.filename or "")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    sv_set = {r[0] for r in db.query(NguoiDung.manguoidung).filter(NguoiDung.quyen == "sinhvien").all()}
    hp_set = {r[0] for r in db.query(HocPhan.mahocphan).all()}
    existing = {(r.masv, r.mahocphan) for r in db.query(DangKyHocPhan).all()}

    imported = skipped = 0
    errors: list[ImportErrorItem] = []

    for idx, raw in enumerate(rows, start=2):
        mahp, masv = _extract_enrollment_pair(raw)
        if not mahp or not masv:
            errors.append(ImportErrorItem(row=idx, reason="Thiếu mahocphan hoặc masv.", data=raw))
            continue
        if masv not in sv_set:
            errors.append(ImportErrorItem(row=idx, reason=f"Sinh viên '{masv}' không tồn tại.", data=raw))
            continue
        if mahp not in hp_set:
            errors.append(ImportErrorItem(row=idx, reason=f"Học phần '{mahp}' không tồn tại.", data=raw))
            continue
        pair = (masv, mahp)
        if pair in existing:
            skipped += 1
            continue
        db.add(DangKyHocPhan(masv=masv, mahocphan=mahp))
        existing.add(pair)
        imported += 1

    db.commit()
    return ImportReportOut(total_rows=len(rows), imported_count=imported, skipped_count=skipped, errors=errors)


@router.delete("/{masv}/{mahocphan}")
def delete_enrollment(
    masv: str,
    mahocphan: str,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    rec = db.query(DangKyHocPhan).filter(DangKyHocPhan.masv == masv, DangKyHocPhan.mahocphan == mahocphan).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Không tìm thấy bản ghi đăng ký.")
    db.delete(rec)
    db.commit()
    return {"message": f"Đã xóa đăng ký {masv} - {mahocphan}."}
