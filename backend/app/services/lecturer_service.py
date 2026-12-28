"""Nghiệp vụ Phân hệ Giảng viên (db_khaosathocphan).

Cam kết nghiệp vụ:
- Mọi truy vấn học phần & kết quả khảo sát đều ràng buộc `HocPhan.magiangvien == magiangvien`.
- Tuyệt đối KHÔNG trả về `masv` hay thông tin định danh sinh viên trong kết quả khảo sát.
"""

from collections import defaultdict
from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session, aliased

from app.models.v2 import (
    CauHoi,
    CauTraLoi,
    CauTraLoiChuDe,
    DangKyHocPhan,
    DanhMucCamXuc,
    DanhMucChuDe,
    HocKy,
    HocPhan,
    KetQuaCamXuc,
    Khoa,
    Lop,
    NguoiDung,
    PhanHoi,
    ThongBao,
)
from app.schemas.lecturer import (
    AnonymousFeedbackItem,
    AnonymousFeedbackListResponse,
    AnonymousFeedbackTopic,
    AspectGroupScore,
    LecturerChangePassword,
    LecturerCourseItem,
    LecturerNotificationItem,
    LecturerProfileResponse,
    LecturerProfileUpdate,
    LecturerResultsOverviewResponse,
    LecturerTermItem,
    SentimentStat,
    TopicSentimentStat,
    WorkloadLevelItem,
    WorkloadQuestionStat,
)
from app.utils.security import hash_password, verify_password

WORKLOAD_LABELS = {
    1: "Quá ít",
    2: "Hơi ít",
    3: "Phù hợp",
    4: "Hơi nhiều",
    5: "Quá nhiều",
}

SENTIMENT_ORDER = ["Tích cực", "Trung tính", "Tiêu cực"]


def extract_class_code(mahocphan: str, known_lops: dict[str, str]) -> tuple[str, str | None]:
    """Tách mã lớp từ mã học phần.

    Ưu tiên định dạng mới `DA23TTB_12627_01` → `DA23TTB`.
    Nếu phần tử đầu không nằm trong bảng `lop` nhưng một phần tử khác nằm trong bảng `lop`
    (ví dụ dữ liệu cũ `XLA_DA23TTB`), sẽ tự nhận diện `DA23TTB`.
    """
    parts = [p.strip() for p in (mahocphan or "").split("_") if p.strip()]
    if not parts:
        return mahocphan, None
    if parts[0] in known_lops:
        return parts[0], known_lops[parts[0]]
    for part in parts[1:]:
        if part in known_lops:
            return part, known_lops[part]
    return parts[0], None


# --- 1. HỒ SƠ & ĐỔI MẬT KHẨU ---
def get_lecturer_profile(db: Session, manguoidung: str) -> LecturerProfileResponse:
    user = db.get(NguoiDung, manguoidung)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy tài khoản giảng viên.",
        )

    tenkhoa = None
    if user.makhoa:
        khoa = db.get(Khoa, user.makhoa)
        if khoa:
            tenkhoa = khoa.tenkhoa

    return LecturerProfileResponse(
        manguoidung=user.manguoidung,
        tennguoidung=user.tennguoidung,
        email=user.email,
        quyen=user.quyen,
        sdt=user.sdt,
        url_anh=user.url_anh,
        trangthai=user.trangthai,
        makhoa=user.makhoa,
        tenkhoa=tenkhoa,
    )


def update_lecturer_profile(
    db: Session,
    manguoidung: str,
    data: LecturerProfileUpdate,
) -> LecturerProfileResponse:
    user = db.get(NguoiDung, manguoidung)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy tài khoản giảng viên.",
        )

    updates = data.model_dump(exclude_unset=True)
    if "sdt" in updates:
        user.sdt = updates["sdt"].strip() if isinstance(updates["sdt"], str) else None
    if "url_anh" in updates:
        user.url_anh = updates["url_anh"]
    user.ngaycapnhat = datetime.now()

    db.commit()
    db.refresh(user)
    return get_lecturer_profile(db, manguoidung)


def change_lecturer_password(
    db: Session,
    manguoidung: str,
    data: LecturerChangePassword,
) -> None:
    user = db.get(NguoiDung, manguoidung)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy tài khoản giảng viên.",
        )

    if not verify_password(data.old_password, user.matkhau):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mật khẩu hiện tại không chính xác.",
        )

    if data.new_password != data.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mật khẩu mới và xác nhận mật khẩu không khớp.",
        )

    user.matkhau = hash_password(data.new_password)
    user.ngaycapnhat = datetime.now()
    db.commit()


# --- 2. THÔNG BÁO ---
def _lecturer_notif_filter(manguoidung: str):
    return and_(
        ThongBao.trangthai == "hienthi",
        or_(
            ThongBao.doituongnhan.in_(["tatca", "giangvien"]),
            and_(
                ThongBao.doituongnhan == "canhan",
                ThongBao.manguoinhan == manguoidung,
            ),
        ),
    )


def get_lecturer_notifications(
    db: Session,
    manguoidung: str,
    skip: int = 0,
    limit: int = 50,
) -> list[LecturerNotificationItem]:
    NguoiTao = aliased(NguoiDung)
    rows = (
        db.query(ThongBao, NguoiTao.tennguoidung)
        .outerjoin(NguoiTao, ThongBao.nguoitao == NguoiTao.manguoidung)
        .filter(_lecturer_notif_filter(manguoidung))
        .order_by(ThongBao.thoidiemtb.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return [
        LecturerNotificationItem(
            matb=tb.matb,
            tieudetb=tb.tieudetb,
            noidungtb=tb.noidungtb,
            thoidiemtb=tb.thoidiemtb,
            doituongnhan=tb.doituongnhan,
            ten_nguoitao=ten_nguoitao,
        )
        for tb, ten_nguoitao in rows
    ]


def get_lecturer_notification_detail(
    db: Session,
    matb: int,
    manguoidung: str,
) -> LecturerNotificationItem:
    NguoiTao = aliased(NguoiDung)
    row = (
        db.query(ThongBao, NguoiTao.tennguoidung)
        .outerjoin(NguoiTao, ThongBao.nguoitao == NguoiTao.manguoidung)
        .filter(
            ThongBao.matb == matb,
            _lecturer_notif_filter(manguoidung),
        )
        .first()
    )
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy thông báo hoặc bạn không có quyền xem.",
        )
    tb, ten_nguoitao = row
    return LecturerNotificationItem(
        matb=tb.matb,
        tieudetb=tb.tieudetb,
        noidungtb=tb.noidungtb,
        thoidiemtb=tb.thoidiemtb,
        doituongnhan=tb.doituongnhan,
        ten_nguoitao=ten_nguoitao,
    )


# --- 3. HỌC KỲ & HỌC PHẦN PHỤ TRÁCH ---
def get_lecturer_terms(db: Session, magiangvien: str) -> list[LecturerTermItem]:
    """Lấy danh sách học kỳ có học phần do giảng viên phụ trách (kèm toàn bộ học kỳ nếu chưa có)."""
    rows = (
        db.query(HocKy)
        .join(HocPhan, HocPhan.mahocky == HocKy.mahocky)
        .filter(HocPhan.magiangvien == magiangvien)
        .distinct()
        .order_by(HocKy.ngaybatdau.desc())
        .all()
    )
    return [
        LecturerTermItem(
            mahocky=t.mahocky,
            tenhocky=t.tenhocky,
            namhoc=t.namhoc,
            loaihk=t.loaihk,
            ngaybatdau=t.ngaybatdau.isoformat() if t.ngaybatdau else None,
            ngayketthuc=t.ngayketthuc.isoformat() if t.ngayketthuc else None,
        )
        for t in rows
    ]


def get_lecturer_courses(
    db: Session,
    magiangvien: str,
    mahocky: str | None = None,
    search: str | None = None,
) -> list[LecturerCourseItem]:
    known_lops = {row.malop: row.tenlop for row in db.query(Lop).all()}

    query = (
        db.query(HocPhan, Khoa.tenkhoa, HocKy.tenhocky, HocKy.namhoc)
        .join(Khoa, HocPhan.makhoa == Khoa.makhoa)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .filter(HocPhan.magiangvien == magiangvien)
    )
    if mahocky:
        query = query.filter(HocPhan.mahocky == mahocky)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                HocPhan.mahocphan.ilike(pattern),
                HocPhan.tenhocphan.ilike(pattern),
            )
        )

    rows = query.order_by(HocKy.ngaybatdau.desc(), HocPhan.mahocphan.asc()).all()
    if not rows:
        return []

    hp_codes = [hp.mahocphan for hp, _, _, _ in rows]

    siso_map = dict(
        db.query(DangKyHocPhan.mahocphan, func.count(DangKyHocPhan.masv))
        .filter(DangKyHocPhan.mahocphan.in_(hp_codes))
        .group_by(DangKyHocPhan.mahocphan)
        .all()
    )
    phieu_map = dict(
        db.query(PhanHoi.mahocphan, func.count(PhanHoi.maphanhoi))
        .filter(
            PhanHoi.mahocphan.in_(hp_codes),
            PhanHoi.trangthaiphieu == "da_gui",
        )
        .group_by(PhanHoi.mahocphan)
        .all()
    )

    items: list[LecturerCourseItem] = []
    for hp, tenkhoa, tenhocky, namhoc in rows:
        lop_code, tenlop = extract_class_code(hp.mahocphan, known_lops)
        items.append(
            LecturerCourseItem(
                mahocphan=hp.mahocphan,
                tenhocphan=hp.tenhocphan,
                mota=hp.mota,
                lop=lop_code,
                tenlop=tenlop,
                makhoa=hp.makhoa,
                tenkhoa=tenkhoa,
                mahocky=hp.mahocky,
                tenhocky=tenhocky,
                namhoc=namhoc,
                siso=int(siso_map.get(hp.mahocphan, 0)),
                sophieu_danop=int(phieu_map.get(hp.mahocphan, 0)),
            )
        )
    return items


def _get_scoped_course_codes(
    db: Session,
    magiangvien: str,
    mahocky: str | None = None,
    mahocphan: str | None = None,
) -> list[str]:
    query = db.query(HocPhan.mahocphan).filter(HocPhan.magiangvien == magiangvien)
    if mahocky:
        query = query.filter(HocPhan.mahocky == mahocky)
    if mahocphan:
        query = query.filter(HocPhan.mahocphan == mahocphan)
    codes = [row[0] for row in query.all()]

    if mahocphan and not codes:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Học phần không tồn tại hoặc không thuộc quyền phụ trách của bạn.",
        )
    return codes


# --- 4. KẾT QUẢ KHẢO SÁT (KHỐI 1 ĐỊNH LƯỢNG + KHỐI 2 NLP) ---
def get_lecturer_results_overview(
    db: Session,
    magiangvien: str,
    mahocky: str | None = None,
    mahocphan: str | None = None,
) -> LecturerResultsOverviewResponse:
    hp_codes = _get_scoped_course_codes(db, magiangvien, mahocky, mahocphan)

    all_sentiments = [row.tencamxuc for row in db.query(DanhMucCamXuc).all()]
    ordered_sentiments = [s for s in SENTIMENT_ORDER if s in all_sentiments] + [
        s for s in all_sentiments if s not in SENTIMENT_ORDER
    ]
    all_topics = [row.tenchude for row in db.query(DanhMucChuDe).order_by(DanhMucChuDe.machude).all()]

    if not hp_codes:
        return LecturerResultsOverviewResponse(
            mahocky=mahocky,
            mahocphan=mahocphan,
            tong_phieu=0,
            tong_siso=0,
            tyle_thamgia=0.0,
            diem_tb_chung=None,
            tong_nhanxet_vanban=0,
            da_phantich_nlp=0,
            nhom_tieuchi=[],
            khoiluong_hoctap=[],
            phanbo_camxuc=[
                SentimentStat(tencamxuc=s, soluong=0, tyle=0.0) for s in ordered_sentiments
            ],
            chude_camxuc=[
                TopicSentimentStat(
                    tenchude=t,
                    tong_luot=0,
                    tichcuc=0,
                    trungtinh=0,
                    tieucuc=0,
                    tyle_tieucuc=0.0,
                )
                for t in all_topics
            ],
        )

    # Sĩ số đăng ký & tổng số phiếu đã nộp
    tong_siso = int(
        db.query(func.count(DangKyHocPhan.masv))
        .filter(DangKyHocPhan.mahocphan.in_(hp_codes))
        .scalar()
        or 0
    )
    ph_ids = [
        row[0]
        for row in db.query(PhanHoi.maphanhoi)
        .filter(
            PhanHoi.mahocphan.in_(hp_codes),
            PhanHoi.trangthaiphieu == "da_gui",
        )
        .all()
    ]
    tong_phieu = len(ph_ids)
    tyle_thamgia = round(tong_phieu / tong_siso * 100, 1) if tong_siso > 0 else 0.0

    # --- KHỐI 1A: Điểm TB Phần A & B (loaich = 'dongy') ---
    nhom_tieuchi: list[AspectGroupScore] = []
    diem_tb_chung: float | None = None

    if ph_ids:
        score_rows = (
            db.query(CauHoi.phan, CauHoi.nhomch, CauHoi.thutuch, CauTraLoi.diem)
            .join(CauTraLoi, CauTraLoi.macauhoi == CauHoi.macauhoi)
            .filter(
                CauTraLoi.maphanhoi.in_(ph_ids),
                CauHoi.loaich == "dongy",
                CauTraLoi.diem.isnot(None),
            )
            .all()
        )
        group_scores: dict[tuple[str, str], list[int]] = defaultdict(list)
        group_order: dict[tuple[str, str], int] = {}
        all_dongy_scores: list[int] = []

        for phan, nhomch, thutuch, diem in score_rows:
            label_nhom = nhomch or phan
            key = (phan, label_nhom)
            group_scores[key].append(int(diem))
            if key not in group_order or thutuch < group_order[key]:
                group_order[key] = thutuch
            all_dongy_scores.append(int(diem))

        if all_dongy_scores:
            diem_tb_chung = round(sum(all_dongy_scores) / len(all_dongy_scores), 2)

        for key in sorted(group_scores.keys(), key=lambda k: group_order[k]):
            vals = group_scores[key]
            nhom_tieuchi.append(
                AspectGroupScore(
                    phan=key[0],
                    nhomch=key[1],
                    diem_tb=round(sum(vals) / len(vals), 2),
                    soluot_danhgia=len(vals),
                )
            )

    # --- KHỐI 1B: Phân bố câu hỏi thời lượng (loaich = 'thoiluong', thang 1..5) ---
    khoiluong_hoctap: list[WorkloadQuestionStat] = []
    if ph_ids:
        wl_rows = (
            db.query(
                CauHoi.macauhoi,
                CauHoi.phan,
                CauHoi.kyhieuch,
                CauHoi.noidungch,
                CauHoi.thutuch,
                CauTraLoi.diem,
            )
            .join(CauTraLoi, CauTraLoi.macauhoi == CauHoi.macauhoi)
            .filter(
                CauTraLoi.maphanhoi.in_(ph_ids),
                CauHoi.loaich == "thoiluong",
                CauTraLoi.diem.isnot(None),
            )
            .all()
        )
        wl_meta: dict[int, tuple[str, str, str, int]] = {}
        wl_counts: dict[int, dict[int, int]] = defaultdict(lambda: {i: 0 for i in range(1, 6)})

        for macauhoi, phan, kyhieuch, noidungch, thutuch, diem in wl_rows:
            wl_meta[macauhoi] = (phan, kyhieuch, noidungch, thutuch)
            if 1 <= int(diem) <= 5:
                wl_counts[macauhoi][int(diem)] += 1

        for macauhoi in sorted(wl_meta.keys(), key=lambda mid: wl_meta[mid][3]):
            phan, kyhieuch, noidungch, _ = wl_meta[macauhoi]
            counts = wl_counts[macauhoi]
            total = sum(counts.values())
            phanbo = [
                WorkloadLevelItem(
                    muc=m,
                    nhan=WORKLOAD_LABELS[m],
                    soluong=counts[m],
                    tyle=round(counts[m] / total * 100, 1) if total > 0 else 0.0,
                )
                for m in range(1, 6)
            ]
            khoiluong_hoctap.append(
                WorkloadQuestionStat(
                    phan=phan,
                    macauhoi=macauhoi,
                    kyhieuch=kyhieuch,
                    noidungch=noidungch,
                    tong_luot=total,
                    phanbo=phanbo,
                )
            )

    # --- KHỐI 2: Phân tích phản hồi văn bản NLP (Phần D: loaich = 'tuluan') ---
    tong_nhanxet_vanban = 0
    da_phantich_nlp = 0
    sentiment_counts: dict[str, int] = {s: 0 for s in ordered_sentiments}
    topic_matrix: dict[str, dict[str, int]] = {
        t: {"Tích cực": 0, "Trung tính": 0, "Tiêu cực": 0} for t in all_topics
    }

    if ph_ids:
        text_ids = [
            row[0]
            for row in db.query(CauTraLoi.macautraloi)
            .join(CauHoi, CauTraLoi.macauhoi == CauHoi.macauhoi)
            .filter(
                CauTraLoi.maphanhoi.in_(ph_ids),
                CauHoi.loaich == "tuluan",
                CauTraLoi.noidungvanban.isnot(None),
                CauTraLoi.noidungvanban != "",
            )
            .all()
        ]
        tong_nhanxet_vanban = len(text_ids)

        if text_ids:
            kq_rows = (
                db.query(KetQuaCamXuc.macautraloi, DanhMucCamXuc.tencamxuc)
                .join(DanhMucCamXuc, KetQuaCamXuc.macamxuc == DanhMucCamXuc.macamxuc)
                .filter(KetQuaCamXuc.macautraloi.in_(text_ids))
                .all()
            )
            da_phantich_nlp = len(kq_rows)
            sent_by_answer: dict[int, str] = {}
            for macautraloi, tencamxuc in kq_rows:
                sent_by_answer[macautraloi] = tencamxuc
                sentiment_counts[tencamxuc] = sentiment_counts.get(tencamxuc, 0) + 1

            topic_rows = (
                db.query(CauTraLoiChuDe.macautraloi, DanhMucChuDe.tenchude)
                .join(DanhMucChuDe, CauTraLoiChuDe.machude == DanhMucChuDe.machude)
                .filter(CauTraLoiChuDe.macautraloi.in_(text_ids))
                .all()
            )
            for macautraloi, tenchude in topic_rows:
                if tenchude not in topic_matrix:
                    topic_matrix[tenchude] = {"Tích cực": 0, "Trung tính": 0, "Tiêu cực": 0}
                sent_name = sent_by_answer.get(macautraloi)
                if sent_name in topic_matrix[tenchude]:
                    topic_matrix[tenchude][sent_name] += 1
                else:
                    topic_matrix[tenchude]["Trung tính"] += 1

    phanbo_camxuc = [
        SentimentStat(
            tencamxuc=s,
            soluong=sentiment_counts.get(s, 0),
            tyle=round(sentiment_counts.get(s, 0) / da_phantich_nlp * 100, 1)
            if da_phantich_nlp > 0
            else 0.0,
        )
        for s in ordered_sentiments
    ]

    chude_camxuc: list[TopicSentimentStat] = []
    for t_name in topic_matrix:
        counts = topic_matrix[t_name]
        total = counts["Tích cực"] + counts["Trung tính"] + counts["Tiêu cực"]
        chude_camxuc.append(
            TopicSentimentStat(
                tenchude=t_name,
                tong_luot=total,
                tichcuc=counts["Tích cực"],
                trungtinh=counts["Trung tính"],
                tieucuc=counts["Tiêu cực"],
                tyle_tieucuc=round(counts["Tiêu cực"] / total * 100, 1) if total > 0 else 0.0,
            )
        )
    chude_camxuc.sort(key=lambda x: (-x.tong_luot, x.tenchude))

    return LecturerResultsOverviewResponse(
        mahocky=mahocky,
        mahocphan=mahocphan,
        tong_phieu=tong_phieu,
        tong_siso=tong_siso,
        tyle_thamgia=tyle_thamgia,
        diem_tb_chung=diem_tb_chung,
        tong_nhanxet_vanban=tong_nhanxet_vanban,
        da_phantich_nlp=da_phantich_nlp,
        nhom_tieuchi=nhom_tieuchi,
        khoiluong_hoctap=khoiluong_hoctap,
        phanbo_camxuc=phanbo_camxuc,
        chude_camxuc=chude_camxuc,
    )


def get_lecturer_anonymous_feedbacks(
    db: Session,
    magiangvien: str,
    mahocky: str | None = None,
    mahocphan: str | None = None,
    camxuc: str | None = None,
    chude: str | None = None,
    search: str | None = None,
    skip: int = 0,
    limit: int = 20,
) -> AnonymousFeedbackListResponse:
    hp_codes = _get_scoped_course_codes(db, magiangvien, mahocky, mahocphan)
    if not hp_codes:
        return AnonymousFeedbackListResponse(total=0, items=[])

    query = (
        db.query(
            CauTraLoi.macautraloi,
            HocPhan.mahocphan,
            HocPhan.tenhocphan,
            CauHoi.kyhieuch,
            CauHoi.noidungch,
            CauTraLoi.noidungvanban,
            DanhMucCamXuc.tencamxuc,
            KetQuaCamXuc.dotincay.label("dotincay_camxuc"),
            PhanHoi.thoigiangui,
        )
        .join(PhanHoi, CauTraLoi.maphanhoi == PhanHoi.maphanhoi)
        .join(HocPhan, PhanHoi.mahocphan == HocPhan.mahocphan)
        .join(CauHoi, CauTraLoi.macauhoi == CauHoi.macauhoi)
        .outerjoin(KetQuaCamXuc, CauTraLoi.macautraloi == KetQuaCamXuc.macautraloi)
        .outerjoin(DanhMucCamXuc, KetQuaCamXuc.macamxuc == DanhMucCamXuc.macamxuc)
        .filter(
            PhanHoi.mahocphan.in_(hp_codes),
            PhanHoi.trangthaiphieu == "da_gui",
            CauHoi.loaich == "tuluan",
            CauTraLoi.noidungvanban.isnot(None),
            CauTraLoi.noidungvanban != "",
        )
    )

    if camxuc:
        query = query.filter(DanhMucCamXuc.tencamxuc == camxuc)
    if chude:
        query = (
            query.join(CauTraLoiChuDe, CauTraLoi.macautraloi == CauTraLoiChuDe.macautraloi)
            .join(DanhMucChuDe, CauTraLoiChuDe.machude == DanhMucChuDe.machude)
            .filter(DanhMucChuDe.tenchude == chude)
        )
    if search and search.strip():
        query = query.filter(CauTraLoi.noidungvanban.ilike(f"%{search.strip()}%"))

    total = query.order_by(None).count()
    rows = (
        query.order_by(PhanHoi.thoigiangui.desc().nullslast(), CauTraLoi.macautraloi.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    answer_ids = [row.macautraloi for row in rows]
    topics_by_ans: dict[int, list[AnonymousFeedbackTopic]] = defaultdict(list)
    if answer_ids:
        t_rows = (
            db.query(
                CauTraLoiChuDe.macautraloi,
                DanhMucChuDe.tenchude,
                CauTraLoiChuDe.dotincay,
            )
            .join(DanhMucChuDe, CauTraLoiChuDe.machude == DanhMucChuDe.machude)
            .filter(CauTraLoiChuDe.macautraloi.in_(answer_ids))
            .order_by(CauTraLoiChuDe.dotincay.desc())
            .all()
        )
        for macautraloi, tenchude, dotincay in t_rows:
            topics_by_ans[macautraloi].append(
                AnonymousFeedbackTopic(
                    tenchude=tenchude,
                    dotincay=round(float(dotincay), 4),
                )
            )

    items = [
        AnonymousFeedbackItem(
            macautraloi=row.macautraloi,
            mahocphan=row.mahocphan,
            tenhocphan=row.tenhocphan,
            kyhieuch=row.kyhieuch,
            noidungch=row.noidungch,
            noidungvanban=row.noidungvanban,
            tencamxuc=row.tencamxuc,
            dotincay_camxuc=round(float(row.dotincay_camxuc), 4)
            if row.dotincay_camxuc is not None
            else None,
            chudes=topics_by_ans.get(row.macautraloi, []),
            thoigiangui=row.thoigiangui,
        )
        for row in rows
    ]

    return AnonymousFeedbackListResponse(total=total, items=items)
