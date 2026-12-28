"""Service tổng hợp Kết quả khảo sát, NLP & Gemini AI cho Quản trị viên v2."""

from collections import defaultdict
import json
import re
import requests
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.v2 import (
    CauHoi,
    CauTraLoi,
    CauTraLoiChuDe,
    DangKyHocPhan,
    DanhMucCamXuc,
    DanhMucChuDe,
    DotKhaoSat,
    HocKy,
    HocPhan,
    KetQuaCamXuc,
    Khoa,
    Lop,
    NguoiDung,
    PhanHoi,
)
from app.schemas.admin_v2 import (
    AdminResultsOverviewOut,
    CourseDetailMeta,
    CourseSummaryRow,
    LecturerSummaryRow,
)
from app.schemas.lecturer import (
    AiActionItem,
    AiRecommendationResponse,
    AnonymousFeedbackItem,
    AnonymousFeedbackListResponse,
    AnonymousFeedbackTopic,
    AspectGroupScore,
    SentimentStat,
    TopicSentimentStat,
    WorkloadLevelItem,
    WorkloadQuestionStat,
)
from app.services.lecturer_service import SENTIMENT_ORDER, WORKLOAD_LABELS, extract_class_code


def get_filter_options(db: Session) -> dict:
    khoas = [
        {"makhoa": k.makhoa, "tenkhoa": k.tenkhoa}
        for k in db.query(Khoa).order_by(Khoa.tenkhoa).all()
    ]
    hockys = [
        {
            "mahocky": h.mahocky,
            "tenhocky": h.tenhocky,
            "namhoc": h.namhoc,
        }
        for h in db.query(HocKy).order_by(HocKy.ngaybatdau.desc()).all()
    ]
    dotkhaosats = [
        {
            "madotks": d.madotks,
            "tendotks": d.tendotks,
            "mahocky": d.mahocky,
            "trangthai": d.trangthai,
        }
        for d in db.query(DotKhaoSat).order_by(DotKhaoSat.thoidiemtao.desc()).all()
    ]
    giangviens = [
        {
            "manguoidung": u.manguoidung,
            "tennguoidung": u.tennguoidung,
            "makhoa": u.makhoa,
        }
        for u in db.query(NguoiDung)
        .filter(NguoiDung.quyen == "giangvien")
        .order_by(NguoiDung.tennguoidung)
        .all()
    ]
    hocphans = [
        {
            "mahocphan": hp.mahocphan,
            "tenhocphan": hp.tenhocphan,
            "makhoa": hp.makhoa,
            "mahocky": hp.mahocky,
            "magiangvien": hp.magiangvien,
        }
        for hp in db.query(HocPhan).order_by(HocPhan.mahocphan).all()
    ]
    return {
        "khoas": khoas,
        "hockys": hockys,
        "dotkhaosats": dotkhaosats,
        "giangviens": giangviens,
        "hocphans": hocphans,
    }


def _scoped_course_codes(
    db: Session,
    makhoa: str | None = None,
    mahocky: str | None = None,
    magiangvien: str | None = None,
    mahocphan: str | None = None,
    madotks: int | None = None,
) -> list[str]:
    effective_hocky = mahocky
    if madotks and not effective_hocky:
        dot = db.get(DotKhaoSat, madotks)
        if not dot:
            return []
        effective_hocky = dot.mahocky

    q = db.query(HocPhan.mahocphan)
    if makhoa:
        q = q.filter(HocPhan.makhoa == makhoa)
    if effective_hocky:
        q = q.filter(HocPhan.mahocky == effective_hocky)
    if magiangvien:
        q = q.filter(HocPhan.magiangvien == magiangvien)
    if mahocphan:
        q = q.filter(HocPhan.mahocphan == mahocphan)
    return [row[0] for row in q.all()]


def get_admin_results_overview(
    db: Session,
    makhoa: str | None = None,
    mahocky: str | None = None,
    magiangvien: str | None = None,
    mahocphan: str | None = None,
    madotks: int | None = None,
) -> AdminResultsOverviewOut:
    hp_codes = _scoped_course_codes(db, makhoa, mahocky, magiangvien, mahocphan, madotks)

    all_sentiments = [r.tencamxuc for r in db.query(DanhMucCamXuc).all()]
    ordered_sentiments = [s for s in SENTIMENT_ORDER if s in all_sentiments] + [
        s for s in all_sentiments if s not in SENTIMENT_ORDER
    ]
    all_topics = [r.tenchude for r in db.query(DanhMucChuDe).order_by(DanhMucChuDe.machude).all()]

    if not hp_codes:
        return AdminResultsOverviewOut(
            madotks=madotks,
            makhoa=makhoa,
            mahocky=mahocky,
            magiangvien=magiangvien,
            mahocphan=mahocphan,
            tong_phieu=0,
            so_phieu_nhap=0,
            tong_siso=0,
            tyle_thamgia=0.0,
            diem_tb_chung=None,
            tong_nhanxet_vanban=0,
            da_phantich_nlp=0,
            so_phieu_chua_nlp=0,
            so_phieu_loi_nlp=0,
            nhom_tieuchi=[],
            khoiluong_hoctap=[],
            phanbo_camxuc=[SentimentStat(tencamxuc=s, soluong=0, tyle=0.0) for s in ordered_sentiments],
            chude_camxuc=[
                TopicSentimentStat(
                    tenchude=t, tong_luot=0, tichcuc=0, trungtinh=0, tieucuc=0, tyle_tieucuc=0.0
                )
                for t in all_topics
            ],
            bang_giangvien=[],
            bang_hocphan=[],
            chitiet_hocphan=None,
        )

    tong_siso = int(
        db.query(func.count(DangKyHocPhan.masv))
        .filter(DangKyHocPhan.mahocphan.in_(hp_codes))
        .scalar()
        or 0
    )

    ph_q = db.query(
        PhanHoi.maphanhoi,
        PhanHoi.mahocphan,
        PhanHoi.trangthaiphantich,
    ).filter(PhanHoi.mahocphan.in_(hp_codes), PhanHoi.trangthaiphieu == "da_gui")
    ph_draft_q = db.query(func.count(PhanHoi.maphanhoi)).filter(
        PhanHoi.mahocphan.in_(hp_codes), PhanHoi.trangthaiphieu == "nhap"
    )
    if madotks:
        ph_q = ph_q.filter(PhanHoi.madotks == madotks)
        ph_draft_q = ph_draft_q.filter(PhanHoi.madotks == madotks)

    ph_rows = ph_q.all()
    so_phieu_nhap = int(ph_draft_q.scalar() or 0)
    ph_ids = [r[0] for r in ph_rows]
    so_phieu_chua_nlp = sum(1 for r in ph_rows if r[2] != "da_phan_tich")
    so_phieu_loi_nlp = sum(1 for r in ph_rows if r[2] == "loi")
    tong_phieu = len(ph_ids)
    tyle_thamgia = round(tong_phieu / tong_siso * 100, 1) if tong_siso > 0 else 0.0

    # --- Phần A & B ---
    nhom_tieuchi: list[AspectGroupScore] = []
    diem_tb_chung: float | None = None
    hp_score_map: dict[str, list[int]] = defaultdict(list)

    if ph_ids:
        score_rows = (
            db.query(PhanHoi.mahocphan, CauHoi.phan, CauHoi.nhomch, CauHoi.thutuch, CauTraLoi.diem)
            .join(CauTraLoi, CauTraLoi.maphanhoi == PhanHoi.maphanhoi)
            .join(CauHoi, CauTraLoi.macauhoi == CauHoi.macauhoi)
            .filter(
                PhanHoi.maphanhoi.in_(ph_ids),
                CauHoi.loaich == "dongy",
                CauTraLoi.diem.isnot(None),
            )
            .all()
        )
        group_scores: dict[tuple[str, str], list[int]] = defaultdict(list)
        group_order: dict[tuple[str, str], int] = {}
        all_scores: list[int] = []
        for hp_c, phan, nhomch, thutuch, diem in score_rows:
            d_val = int(diem)
            key = (phan, nhomch or phan)
            group_scores[key].append(d_val)
            hp_score_map[hp_c].append(d_val)
            if key not in group_order or thutuch < group_order[key]:
                group_order[key] = thutuch
            all_scores.append(d_val)

        if all_scores:
            diem_tb_chung = round(sum(all_scores) / len(all_scores), 2)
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

    # --- Phần thời lượng (loaich = 'thoiluong') ---
    khoiluong_hoctap: list[WorkloadQuestionStat] = []
    if ph_ids:
        wl_rows = (
            db.query(CauHoi.macauhoi, CauHoi.phan, CauHoi.kyhieuch, CauHoi.noidungch, CauHoi.thutuch, CauTraLoi.diem)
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
            khoiluong_hoctap.append(
                WorkloadQuestionStat(
                    phan=phan,
                    macauhoi=macauhoi,
                    kyhieuch=kyhieuch,
                    noidungch=noidungch,
                    tong_luot=total,
                    phanbo=[
                        WorkloadLevelItem(
                            muc=m,
                            nhan=WORKLOAD_LABELS[m],
                            soluong=counts[m],
                            tyle=round(counts[m] / total * 100, 1) if total > 0 else 0.0,
                        )
                        for m in range(1, 6)
                    ],
                )
            )

    # --- Phần D (NLP) ---
    tong_nhanxet_vanban = 0
    da_phantich_nlp = 0
    sentiment_counts: dict[str, int] = {s: 0 for s in ordered_sentiments}
    topic_matrix: dict[str, dict[str, int]] = {
        t: {"Tích cực": 0, "Trung tính": 0, "Tiêu cực": 0} for t in all_topics
    }
    hp_sent_counts: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "neg": 0})

    if ph_ids:
        text_rows = (
            db.query(CauTraLoi.macautraloi, PhanHoi.mahocphan)
            .join(PhanHoi, CauTraLoi.maphanhoi == PhanHoi.maphanhoi)
            .join(CauHoi, CauTraLoi.macauhoi == CauHoi.macauhoi)
            .filter(
                CauTraLoi.maphanhoi.in_(ph_ids),
                CauHoi.loaich == "tuluan",
                CauTraLoi.noidungvanban.isnot(None),
                CauTraLoi.noidungvanban != "",
            )
            .all()
        )
        tong_nhanxet_vanban = len(text_rows)
        ans_to_hp = {r[0]: r[1] for r in text_rows}
        text_ids = list(ans_to_hp.keys())

        if text_ids:
            kq_rows = (
                db.query(KetQuaCamXuc.macautraloi, DanhMucCamXuc.tencamxuc)
                .join(DanhMucCamXuc, KetQuaCamXuc.macamxuc == DanhMucCamXuc.macamxuc)
                .filter(KetQuaCamXuc.macautraloi.in_(text_ids))
                .all()
            )
            da_phantich_nlp = len(kq_rows)
            sent_by_ans: dict[int, str] = {}
            for aid, s_name in kq_rows:
                sent_by_ans[aid] = s_name
                sentiment_counts[s_name] = sentiment_counts.get(s_name, 0) + 1
                hpc = ans_to_hp[aid]
                hp_sent_counts[hpc]["total"] += 1
                if s_name == "Tiêu cực":
                    hp_sent_counts[hpc]["neg"] += 1

            t_rows = (
                db.query(CauTraLoiChuDe.macautraloi, DanhMucChuDe.tenchude)
                .join(DanhMucChuDe, CauTraLoiChuDe.machude == DanhMucChuDe.machude)
                .filter(CauTraLoiChuDe.macautraloi.in_(text_ids))
                .all()
            )
            for aid, t_name in t_rows:
                if t_name not in topic_matrix:
                    topic_matrix[t_name] = {"Tích cực": 0, "Trung tính": 0, "Tiêu cực": 0}
                sn = sent_by_ans.get(aid, "Trung tính")
                topic_matrix[t_name][sn if sn in topic_matrix[t_name] else "Trung tính"] += 1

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

    chude_camxuc = []
    for t_name, cnt in topic_matrix.items():
        tot = cnt["Tích cực"] + cnt["Trung tính"] + cnt["Tiêu cực"]
        chude_camxuc.append(
            TopicSentimentStat(
                tenchude=t_name,
                tong_luot=tot,
                tichcuc=cnt["Tích cực"],
                trungtinh=cnt["Trung tính"],
                tieucuc=cnt["Tiêu cực"],
                tyle_tieucuc=round(cnt["Tiêu cực"] / tot * 100, 1) if tot > 0 else 0.0,
            )
        )
    chude_camxuc.sort(key=lambda x: (-x.tong_luot, x.tenchude))

    # --- Bảng tóm tắt theo giảng viên & theo học phần ---
    known_lops = {r.malop: r.tenlop for r in db.query(Lop).all()}
    hp_detail_rows = (
        db.query(
            HocPhan.mahocphan,
            HocPhan.tenhocphan,
            HocPhan.mota,
            HocPhan.mahocky,
            HocKy.tenhocky,
            HocKy.namhoc,
            HocPhan.magiangvien,
            NguoiDung.tennguoidung,
            Khoa.tenkhoa,
        )
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .join(NguoiDung, HocPhan.magiangvien == NguoiDung.manguoidung)
        .join(Khoa, HocPhan.makhoa == Khoa.makhoa)
        .filter(HocPhan.mahocphan.in_(hp_codes))
        .order_by(HocPhan.mahocphan)
        .all()
    )
    siso_by_hp = dict(
        db.query(DangKyHocPhan.mahocphan, func.count(DangKyHocPhan.masv))
        .filter(DangKyHocPhan.mahocphan.in_(hp_codes))
        .group_by(DangKyHocPhan.mahocphan)
        .all()
    )
    ph_by_hp: dict[str, int] = defaultdict(int)
    for _, hpc, _ in ph_rows:
        ph_by_hp[hpc] += 1

    gv_agg: dict[str, dict] = {}
    bang_hocphan: list[CourseSummaryRow] = []
    chitiet_hocphan: CourseDetailMeta | None = None

    for hpc, thp, mota, mhk, tenhk, namhoc, mgv, tgv, tk in hp_detail_rows:
        lop_code, _ = extract_class_code(hpc, known_lops)
        scores_hp = hp_score_map.get(hpc, [])
        sent_hp = hp_sent_counts[hpc]
        siso_hp = int(siso_by_hp.get(hpc, 0))
        phieu_hp = ph_by_hp.get(hpc, 0)

        bang_hocphan.append(
            CourseSummaryRow(
                mahocphan=hpc,
                tenhocphan=thp,
                lop=lop_code,
                tenkhoa=tk,
                mahocky=mhk,
                tenhocky=tenhk,
                namhoc=namhoc,
                magiangvien=mgv,
                tengiangvien=tgv,
                sophieu_danop=phieu_hp,
                siso=siso_hp,
                diem_tb=round(sum(scores_hp) / len(scores_hp), 2) if scores_hp else None,
                tyle_tieucuc=round(sent_hp["neg"] / sent_hp["total"] * 100, 1)
                if sent_hp["total"] > 0
                else 0.0,
            )
        )

        if mahocphan and hpc == mahocphan:
            chitiet_hocphan = CourseDetailMeta(
                mahocphan=hpc,
                tenhocphan=thp,
                lop=lop_code,
                tenkhoa=tk,
                tenhocky=tenhk,
                namhoc=namhoc,
                magiangvien=mgv,
                tengiangvien=tgv,
                mota=mota,
            )

        entry = gv_agg.setdefault(
            mgv,
            {
                "tengiangvien": tgv,
                "tenkhoa": tk,
                "sohocphan": 0,
                "sophieu": 0,
                "siso": 0,
                "scores": [],
                "nlp_total": 0,
                "nlp_neg": 0,
            },
        )
        entry["sohocphan"] += 1
        entry["sophieu"] += phieu_hp
        entry["siso"] += siso_hp
        entry["scores"].extend(scores_hp)
        entry["nlp_total"] += sent_hp["total"]
        entry["nlp_neg"] += sent_hp["neg"]

    bang_giangvien = [
        LecturerSummaryRow(
            magiangvien=mgv,
            tengiangvien=v["tengiangvien"],
            tenkhoa=v["tenkhoa"],
            sohocphan=v["sohocphan"],
            sophieu_danop=v["sophieu"],
            tong_siso=v["siso"],
            diem_tb=round(sum(v["scores"]) / len(v["scores"]), 2) if v["scores"] else None,
            tyle_tieucuc=round(v["nlp_neg"] / v["nlp_total"] * 100, 1)
            if v["nlp_total"] > 0
            else 0.0,
        )
        for mgv, v in sorted(gv_agg.items(), key=lambda x: x[1]["tengiangvien"])
    ]

    return AdminResultsOverviewOut(
        madotks=madotks,
        makhoa=makhoa,
        mahocky=mahocky,
        magiangvien=magiangvien,
        mahocphan=mahocphan,
        tong_phieu=tong_phieu,
        so_phieu_nhap=so_phieu_nhap,
        tong_siso=tong_siso,
        tyle_thamgia=tyle_thamgia,
        diem_tb_chung=diem_tb_chung,
        tong_nhanxet_vanban=tong_nhanxet_vanban,
        da_phantich_nlp=da_phantich_nlp,
        so_phieu_chua_nlp=so_phieu_chua_nlp,
        so_phieu_loi_nlp=so_phieu_loi_nlp,
        nhom_tieuchi=nhom_tieuchi,
        khoiluong_hoctap=khoiluong_hoctap,
        phanbo_camxuc=phanbo_camxuc,
        chude_camxuc=chude_camxuc,
        bang_giangvien=bang_giangvien,
        bang_hocphan=bang_hocphan,
        chitiet_hocphan=chitiet_hocphan,
    )


def get_admin_anonymous_feedbacks(
    db: Session,
    makhoa: str | None = None,
    mahocky: str | None = None,
    magiangvien: str | None = None,
    mahocphan: str | None = None,
    camxuc: str | None = None,
    chude: str | None = None,
    search: str | None = None,
    skip: int = 0,
    limit: int = 20,
    madotks: int | None = None,
) -> AnonymousFeedbackListResponse:
    hp_codes = _scoped_course_codes(db, makhoa, mahocky, magiangvien, mahocphan, madotks)
    if not hp_codes:
        return AnonymousFeedbackListResponse(total=0, items=[])

    q = (
        db.query(
            CauTraLoi.macautraloi,
            HocPhan.mahocphan,
            HocPhan.tenhocphan,
            CauHoi.kyhieuch,
            CauHoi.noidungch,
            CauTraLoi.noidungvanban,
            CauTraLoi.noidung_daxuly,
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
    if madotks:
        q = q.filter(PhanHoi.madotks == madotks)
    if camxuc:
        q = q.filter(DanhMucCamXuc.tencamxuc == camxuc)
    if chude:
        q = (
            q.join(CauTraLoiChuDe, CauTraLoi.macautraloi == CauTraLoiChuDe.macautraloi)
            .join(DanhMucChuDe, CauTraLoiChuDe.machude == DanhMucChuDe.machude)
            .filter(DanhMucChuDe.tenchude == chude)
        )
    if search and search.strip():
        q = q.filter(CauTraLoi.noidungvanban.ilike(f"%{search.strip()}%"))

    total = q.order_by(None).count()
    rows = q.order_by(PhanHoi.thoigiangui.desc().nullslast(), CauTraLoi.macautraloi.desc()).offset(skip).limit(limit).all()

    answer_ids = [r.macautraloi for r in rows]
    topics_by_ans: dict[int, list[AnonymousFeedbackTopic]] = defaultdict(list)
    if answer_ids:
        t_rows = (
            db.query(CauTraLoiChuDe.macautraloi, DanhMucChuDe.tenchude, CauTraLoiChuDe.dotincay)
            .join(DanhMucChuDe, CauTraLoiChuDe.machude == DanhMucChuDe.machude)
            .filter(CauTraLoiChuDe.macautraloi.in_(answer_ids))
            .order_by(CauTraLoiChuDe.dotincay.desc())
            .all()
        )
        for aid, tname, conf in t_rows:
            topics_by_ans[aid].append(AnonymousFeedbackTopic(tenchude=tname, dotincay=round(float(conf), 4)))

    items = [
        AnonymousFeedbackItem(
            macautraloi=r.macautraloi,
            mahocphan=r.mahocphan,
            tenhocphan=r.tenhocphan,
            kyhieuch=r.kyhieuch,
            noidungch=r.noidungch,
            noidungvanban=r.noidungvanban,
            noidung_daxuly=r.noidung_daxuly,
            tencamxuc=r.tencamxuc,
            dotincay_camxuc=round(float(r.dotincay_camxuc), 4) if r.dotincay_camxuc is not None else None,
            chudes=topics_by_ans.get(r.macautraloi, []),
            thoigiangui=r.thoigiangui,
        )
        for r in rows
    ]
    return AnonymousFeedbackListResponse(total=total, items=items)


def _extract_json(raw_text: str) -> dict | None:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        d = json.loads(cleaned)
        return d if isinstance(d, dict) else None
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if not m:
            return None
        try:
            d = json.loads(m.group(0))
            return d if isinstance(d, dict) else None
        except json.JSONDecodeError:
            return None


def generate_admin_ai_recommendations(
    db: Session,
    makhoa: str | None = None,
    mahocky: str | None = None,
    magiangvien: str | None = None,
    mahocphan: str | None = None,
    madotks: int | None = None,
) -> AiRecommendationResponse:
    overview = get_admin_results_overview(db, makhoa, mahocky, magiangvien, mahocphan, madotks)
    if overview.tong_phieu == 0:
        return AiRecommendationResponse(
            tomtat="Chưa có phiếu khảo sát nào trong phạm vi đã chọn.",
            diem_manh=[],
            van_de_can_luu_y=[],
            de_xuat_cai_thien=[],
            nguon="rule_based",
            model_name=None,
        )

    fb_res = get_admin_anonymous_feedbacks(
        db, makhoa, mahocky, magiangvien, mahocphan, limit=30, madotks=madotks
    )
    api_key = (settings.GEMINI_API_KEY or "").strip()

    if api_key:
        summary_payload = {
            "pham_vi": {
                "madotks": madotks or "Tất cả đợt",
                "makhoa": makhoa or "Tất cả khoa",
                "mahocky": mahocky or "Tất cả học kỳ",
                "magiangvien": magiangvien or "Tất cả giảng viên",
                "mahocphan": mahocphan or "Tất cả học phần",
            },
            "tong_quan": {
                "tong_phieu": overview.tong_phieu,
                "tong_siso": overview.tong_siso,
                "tyle_thamgia": f"{overview.tyle_thamgia}%",
                "diem_tb_phan_A_B": overview.diem_tb_chung,
            },
            "diem_tb_nhom_A_B": [g.model_dump() for g in overview.nhom_tieuchi],
            "phan_C_thang_3_la_phu_hop": [
                {"muc": w.noidungch, "phanbo": [p.model_dump() for p in w.phanbo]}
                for w in overview.khoiluong_hoctap
            ],
            "cam_xuc_phobert": [s.model_dump() for s in overview.phanbo_camxuc],
            "chu_de_mdeberta": [t.model_dump() for t in overview.chude_camxuc if t.tong_luot > 0],
            "nhan_xet_an_danh": [
                {
                    "cau_hoi": f.kyhieuch,
                    "cam_xuc": f.tencamxuc,
                    "chu_de": [c.tenchude for c in f.chudes],
                    "noi_dung": f.noidungvanban,
                }
                for f in fb_res.items
            ],
        }
        prompt = (
            "Bạn là chuyên gia đảm bảo chất lượng đào tạo đại học hỗ trợ Ban Quản trị. "
            "Phân tích dữ liệu khảo sát ẩn danh dưới đây và trả về DUY NHẤT JSON hợp lệ bằng tiếng Việt:\n"
            '{"tomtat": "...", "diem_manh": ["..."], "van_de_can_luu_y": ["..."], '
            '"de_xuat_cai_thien": [{"tieude": "...", "noidung": "...", "mucdo_uutien": "Cao | Trung bình | Thấp"}]}\n'
            "Yêu cầu 3-5 đề xuất hành động cụ thể, khách quan, bám sát số liệu.\n\n"
            f"DỮ LIỆU:\n{json.dumps(summary_payload, ensure_ascii=False)}"
        )
        for model_name in [settings.GEMINI_MODEL or "gemini-3.1-flash-lite", "gemini-3-flash-preview"]:
            try:
                resp = requests.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}",
                    json={
                        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                        "generationConfig": {"temperature": 0.4, "responseMimeType": "application/json"},
                    },
                    timeout=25,
                )
                if resp.status_code != 200:
                    continue
                text_out = (
                    resp.json().get("candidates", [{}])[0]
                    .get("content", {}).get("parts", [{}])[0].get("text", "")
                )
                parsed = _extract_json(text_out)
                if not parsed:
                    continue
                actions = []
                for item in parsed.get("de_xuat_cai_thien", [])[:5]:
                    if isinstance(item, dict) and item.get("tieude") and item.get("noidung"):
                        pr = str(item.get("mucdo_uutien", "Trung bình")).strip()
                        if pr not in ("Cao", "Trung bình", "Thấp"):
                            pr = "Trung bình"
                        actions.append(AiActionItem(tieude=str(item["tieude"]), noidung=str(item["noidung"]), mucdo_uutien=pr))
                return AiRecommendationResponse(
                    tomtat=str(parsed.get("tomtat") or "Hoàn tất phân tích."),
                    diem_manh=[str(x) for x in parsed.get("diem_manh", []) if x][:5],
                    van_de_can_luu_y=[str(x) for x in parsed.get("van_de_can_luu_y", []) if x][:5],
                    de_xuat_cai_thien=actions,
                    nguon="gemini",
                    model_name=model_name,
                )
            except Exception:
                continue

    return AiRecommendationResponse(
        tomtat=f"Tổng hợp từ {overview.tong_phieu} phiếu khảo sát (điểm TB: {overview.diem_tb_chung or 'chưa có'}/5).",
        diem_manh=[f"{g.nhomch}: {g.diem_tb}/5" for g in overview.nhom_tieuchi if g.diem_tb >= 4.2]
        or ["Chưa đủ dữ liệu điểm mạnh nổi bật."],
        van_de_can_luu_y=[f"Chủ đề '{t.tenchude}' có {t.tyle_tieucuc}% phản hồi tiêu cực." for t in overview.chude_camxuc if t.tong_luot > 0 and t.tyle_tieucuc >= 30]
        or ["Chưa phát hiện vấn đề nghiêm trọng."],
        de_xuat_cai_thien=[
            AiActionItem(
                tieude="Rà soát phản hồi ẩn danh tiêu cực",
                noidung="Tập trung đọc các nhận xét có nhãn Tiêu cực để xác định nguyên nhân và phối hợp với giảng viên cải thiện.",
                mucdo_uutien="Trung bình",
            )
        ],
        nguon="rule_based",
        model_name=None,
    )
