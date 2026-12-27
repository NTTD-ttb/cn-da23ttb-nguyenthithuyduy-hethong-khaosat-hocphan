"""ORM Models (SQLAlchemy) cho cơ sở dữ liệu mới `db_khaosathocphan` (17 bảng)."""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


# =====================================================================
# 1. NHÓM NGƯỜI DÙNG & ĐÀO TẠO (6 bảng)
# =====================================================================


class Khoa(Base):
    __tablename__ = "khoa"

    makhoa = Column(String(20), primary_key=True)
    tenkhoa = Column(String(150), nullable=False)
    trangthai = Column(String(20), nullable=False, default="hoatdong")
    ngaytao = Column(DateTime, nullable=False, server_default=func.current_timestamp())

    lops = relationship("Lop", back_populates="khoa")
    nguoidungs = relationship("NguoiDung", back_populates="khoa")
    hocphans = relationship("HocPhan", back_populates="khoa")


class Lop(Base):
    __tablename__ = "lop"

    malop = Column(String(20), primary_key=True)
    tenlop = Column(String(100), nullable=False)
    trangthailop = Column(String(20), nullable=False, default="hoatdong")
    ngaytao = Column(DateTime, nullable=False, server_default=func.current_timestamp())
    ngaycapnhat = Column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
    )
    makhoa = Column(
        String(20),
        ForeignKey("khoa.makhoa", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )

    khoa = relationship("Khoa", back_populates="lops")
    nguoidungs = relationship("NguoiDung", back_populates="lop")


class NguoiDung(Base):
    __tablename__ = "nguoidung"

    manguoidung = Column(String(20), primary_key=True)
    tennguoidung = Column(String(150), nullable=False)
    email = Column(String(150), nullable=False, unique=True)
    matkhau = Column(String(255), nullable=False)
    quyen = Column(String(20), nullable=False)  # 'sinhvien' | 'giangvien' | 'quantrivien'
    sdt = Column(String(15))
    url_anh = Column(Text)
    trangthai = Column(String(20), nullable=False, default="hoatdong")  # 'hoatdong' | 'khoa'
    ngaytao = Column(DateTime, nullable=False, server_default=func.current_timestamp())
    ngaycapnhat = Column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
    )
    malop = Column(
        String(20),
        ForeignKey("lop.malop", onupdate="CASCADE", ondelete="SET NULL"),
    )
    makhoa = Column(
        String(20),
        ForeignKey("khoa.makhoa", onupdate="CASCADE", ondelete="SET NULL"),
    )

    lop = relationship("Lop", back_populates="nguoidungs")
    khoa = relationship("Khoa", back_populates="nguoidungs")
    hocphans_giangday = relationship("HocPhan", back_populates="giangvien")
    dangky_hocphans = relationship("DangKyHocPhan", back_populates="sinhvien")
    phanhois = relationship("PhanHoi", back_populates="sinhvien")
    yeucau_gui = relationship(
        "YeuCauHoTro",
        back_populates="sinhvien",
        foreign_keys="YeuCauHoTro.masv",
    )
    yeucau_xuly = relationship(
        "YeuCauHoTro",
        back_populates="admin",
        foreign_keys="YeuCauHoTro.maadmin",
    )
    thongbao_tao = relationship(
        "ThongBao",
        back_populates="nguoi_tao",
        foreign_keys="ThongBao.nguoitao",
    )
    thongbao_nhan = relationship(
        "ThongBao",
        back_populates="nguoi_nhan",
        foreign_keys="ThongBao.manguoinhan",
    )


class HocKy(Base):
    __tablename__ = "hocky"
    __table_args__ = (
        CheckConstraint("ngayketthuc > ngaybatdau", name="chk_hocky_ngay"),
    )

    mahocky = Column(String(20), primary_key=True)
    tenhocky = Column(String(100), nullable=False)
    namhoc = Column(String(20), nullable=False)
    loaihk = Column(String(10), nullable=False)  # 'HK1' | 'HK2' | 'HK_He'
    ngaybatdau = Column(Date, nullable=False)
    ngayketthuc = Column(Date, nullable=False)

    hocphans = relationship("HocPhan", back_populates="hocky")
    dotkhaosats = relationship("DotKhaoSat", back_populates="hocky")


class HocPhan(Base):
    __tablename__ = "hocphan"

    mahocphan = Column(String(30), primary_key=True)
    tenhocphan = Column(String(200), nullable=False)
    mota = Column(Text)
    makhoa = Column(
        String(20),
        ForeignKey("khoa.makhoa", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )
    mahocky = Column(
        String(20),
        ForeignKey("hocky.mahocky", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )
    magiangvien = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )

    khoa = relationship("Khoa", back_populates="hocphans")
    hocky = relationship("HocKy", back_populates="hocphans")
    giangvien = relationship("NguoiDung", back_populates="hocphans_giangday")
    dangky_sinhvien = relationship("DangKyHocPhan", back_populates="hocphan")
    phanhois = relationship("PhanHoi", back_populates="hocphan")


class DangKyHocPhan(Base):
    __tablename__ = "dangkyhocphan"

    masv = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="CASCADE"),
        primary_key=True,
    )
    mahocphan = Column(
        String(30),
        ForeignKey("hocphan.mahocphan", onupdate="CASCADE", ondelete="CASCADE"),
        primary_key=True,
    )

    sinhvien = relationship("NguoiDung", back_populates="dangky_hocphans")
    hocphan = relationship("HocPhan", back_populates="dangky_sinhvien")


# =====================================================================
# 2. NHÓM KHẢO SÁT (3 bảng)
# =====================================================================


class BoCauHoi(Base):
    __tablename__ = "bocauhoi"

    maboch = Column(Integer, primary_key=True, autoincrement=True)
    tenboch = Column(String(200), nullable=False)
    mota = Column(Text)
    ngaytao = Column(DateTime, nullable=False, server_default=func.current_timestamp())

    cauhois = relationship("CauHoi", back_populates="bocauhoi")
    dotkhaosats = relationship("DotKhaoSat", back_populates="bocauhoi")


class CauHoi(Base):
    __tablename__ = "cauhoi"

    macauhoi = Column(Integer, primary_key=True, autoincrement=True)
    maboch = Column(
        Integer,
        ForeignKey("bocauhoi.maboch", ondelete="CASCADE"),
        nullable=False,
    )
    phan = Column(String(150), nullable=False)
    nhomch = Column(String(200))
    kyhieuch = Column(String(20), nullable=False)
    noidungch = Column(Text, nullable=False)
    loaich = Column(String(20), nullable=False)  # 'dongy' | 'thoiluong' | 'tuluan'
    batbuoc = Column(Boolean, nullable=False, default=True)
    thutuch = Column(Integer, nullable=False)

    bocauhoi = relationship("BoCauHoi", back_populates="cauhois")
    cautralois = relationship("CauTraLoi", back_populates="cauhoi")


class DotKhaoSat(Base):
    __tablename__ = "dotkhaosat"
    __table_args__ = (
        CheckConstraint("tgketthuc > tgbatdau", name="chk_dotks_thoigian"),
        UniqueConstraint("tendotks", "mahocky", name="uq_dotks_ten_hocky"),
    )

    madotks = Column(Integer, primary_key=True, autoincrement=True)
    tendotks = Column(String(200), nullable=False)
    mota = Column(Text)
    tgbatdau = Column(DateTime, nullable=False)
    tgketthuc = Column(DateTime, nullable=False)
    trangthai = Column(String(20), nullable=False, default="nhap")  # 'nhap' | 'lenlich' | 'dangmo' | 'dadong'
    thoidiemtao = Column(DateTime, nullable=False, server_default=func.current_timestamp())
    mahocky = Column(
        String(20),
        ForeignKey("hocky.mahocky", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )
    maboch = Column(
        Integer,
        ForeignKey("bocauhoi.maboch", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )

    hocky = relationship("HocKy", back_populates="dotkhaosats")
    bocauhoi = relationship("BoCauHoi", back_populates="dotkhaosats")
    phanhois = relationship("PhanHoi", back_populates="dotkhaosat")


# =====================================================================
# 3. NHÓM PHẢN HỒI & PHÂN TÍCH NLP (6 bảng)
# =====================================================================


class PhanHoi(Base):
    __tablename__ = "phanhoi"
    __table_args__ = (
        UniqueConstraint("masv", "mahocphan", "madotks", name="uq_phanhoi_sv_hp_dot"),
    )

    maphanhoi = Column(Integer, primary_key=True, autoincrement=True)
    masv = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )
    mahocphan = Column(
        String(30),
        ForeignKey("hocphan.mahocphan", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )
    madotks = Column(
        Integer,
        ForeignKey("dotkhaosat.madotks", ondelete="RESTRICT"),
        nullable=False,
    )
    trangthaiphieu = Column(String(20), nullable=False, default="da_gui")  # 'nhap' | 'da_gui'
    thoigiangui = Column(DateTime)
    trangthaiphantich = Column(
        String(20), nullable=False, default="chua_phan_tich"
    )  # 'chua_phan_tich' | 'da_phan_tich' | 'loi'

    sinhvien = relationship("NguoiDung", back_populates="phanhois")
    hocphan = relationship("HocPhan", back_populates="phanhois")
    dotkhaosat = relationship("DotKhaoSat", back_populates="phanhois")
    cautralois = relationship("CauTraLoi", back_populates="phanhoi")


class CauTraLoi(Base):
    __tablename__ = "cautraloi"
    __table_args__ = (
        UniqueConstraint("maphanhoi", "macauhoi", name="uq_cautraloi_ph_ch"),
    )

    macautraloi = Column(Integer, primary_key=True, autoincrement=True)
    maphanhoi = Column(
        Integer,
        ForeignKey("phanhoi.maphanhoi", ondelete="CASCADE"),
        nullable=False,
    )
    macauhoi = Column(
        Integer,
        ForeignKey("cauhoi.macauhoi", ondelete="RESTRICT"),
        nullable=False,
    )
    diem = Column(SmallInteger)
    noidungvanban = Column(Text)
    noidung_daxuly = Column(Text)

    phanhoi = relationship("PhanHoi", back_populates="cautralois")
    cauhoi = relationship("CauHoi", back_populates="cautralois")
    ketqua_camxuc = relationship("KetQuaCamXuc", back_populates="cautraloi", uselist=False)
    chudes = relationship("CauTraLoiChuDe", back_populates="cautraloi")


class DanhMucCamXuc(Base):
    __tablename__ = "danhmuc_camxuc"

    macamxuc = Column(Integer, primary_key=True, autoincrement=True)
    tencamxuc = Column(String(50), nullable=False, unique=True)

    ketquas = relationship("KetQuaCamXuc", back_populates="camxuc")


class DanhMucChuDe(Base):
    __tablename__ = "danhmuc_chude"

    machude = Column(Integer, primary_key=True, autoincrement=True)
    tenchude = Column(String(100), nullable=False, unique=True)

    cautralois = relationship("CauTraLoiChuDe", back_populates="chude")


class KetQuaCamXuc(Base):
    __tablename__ = "ketqua_camxuc"

    makq = Column(Integer, primary_key=True, autoincrement=True)
    macautraloi = Column(
        Integer,
        ForeignKey("cautraloi.macautraloi", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    macamxuc = Column(
        Integer,
        ForeignKey("danhmuc_camxuc.macamxuc", ondelete="RESTRICT"),
        nullable=False,
    )
    dotincay = Column(Numeric(5, 4), nullable=False)
    thoigianphantich = Column(DateTime, nullable=False, server_default=func.current_timestamp())

    cautraloi = relationship("CauTraLoi", back_populates="ketqua_camxuc")
    camxuc = relationship("DanhMucCamXuc", back_populates="ketquas")


class CauTraLoiChuDe(Base):
    __tablename__ = "cautraloi_chude"

    macautraloi = Column(
        Integer,
        ForeignKey("cautraloi.macautraloi", ondelete="CASCADE"),
        primary_key=True,
    )
    machude = Column(
        Integer,
        ForeignKey("danhmuc_chude.machude", ondelete="RESTRICT"),
        primary_key=True,
    )
    dotincay = Column(Numeric(5, 4), nullable=False)

    cautraloi = relationship("CauTraLoi", back_populates="chudes")
    chude = relationship("DanhMucChuDe", back_populates="cautralois")


# =====================================================================
# 4. NHÓM HỖ TRỢ & THÔNG BÁO (2 bảng)
# =====================================================================


class YeuCauHoTro(Base):
    __tablename__ = "yeucauhotro"

    mayc = Column(Integer, primary_key=True, autoincrement=True)
    loaiyc = Column(String(100), nullable=False)
    tieudeyc = Column(String(200), nullable=False)
    noidungyc = Column(Text, nullable=False)
    thoidiemyc = Column(DateTime, nullable=False, server_default=func.current_timestamp())
    trangthaixuly = Column(
        String(20), nullable=False, default="cho_xu_ly"
    )  # 'cho_xu_ly' | 'dang_xu_ly' | 'da_xu_ly'
    thoidiemxuly = Column(DateTime)
    noidungphanhoi = Column(Text)
    masv = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="CASCADE"),
        nullable=False,
    )
    maadmin = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="SET NULL"),
    )

    sinhvien = relationship("NguoiDung", back_populates="yeucau_gui", foreign_keys=[masv])
    admin = relationship("NguoiDung", back_populates="yeucau_xuly", foreign_keys=[maadmin])


class ThongBao(Base):
    __tablename__ = "thongbao"

    matb = Column(Integer, primary_key=True, autoincrement=True)
    tieudetb = Column(String(200), nullable=False)
    noidungtb = Column(Text, nullable=False)
    thoidiemtb = Column(DateTime, nullable=False, server_default=func.current_timestamp())
    doituongnhan = Column(
        String(20), nullable=False, default="tatca"
    )  # 'tatca' | 'sinhvien' | 'giangvien' | 'canhan'
    trangthai = Column(String(20), nullable=False, default="hienthi")  # 'hienthi' | 'an'
    nguoitao = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="RESTRICT"),
        nullable=False,
    )
    manguoinhan = Column(
        String(20),
        ForeignKey("nguoidung.manguoidung", onupdate="CASCADE", ondelete="CASCADE"),
    )

    nguoi_tao = relationship("NguoiDung", back_populates="thongbao_tao", foreign_keys=[nguoitao])
    nguoi_nhan = relationship("NguoiDung", back_populates="thongbao_nhan", foreign_keys=[manguoinhan])
