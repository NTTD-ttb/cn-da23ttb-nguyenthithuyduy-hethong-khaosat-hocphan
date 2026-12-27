-- =====================================================================
-- HỆ THỐNG THU THẬP VÀ PHÂN TÍCH THÔNG MINH PHẢN HỒI SINH VIÊN
-- DBMS: PostgreSQL (db_khaosathocphan)
-- =====================================================================

-- 1. NHÓM NGƯỜI DÙNG & ĐÀO TẠO (6 bảng)

CREATE TABLE khoa (
    makhoa      VARCHAR(20) PRIMARY KEY,
    tenkhoa     VARCHAR(150) NOT NULL,
    trangthai   VARCHAR(20) NOT NULL DEFAULT 'hoatdong'
                CHECK (trangthai IN ('hoatdong', 'ngung')),
    ngaytao     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lop (
    malop         VARCHAR(20) PRIMARY KEY,
    tenlop        VARCHAR(100) NOT NULL,
    trangthailop  VARCHAR(20) NOT NULL DEFAULT 'hoatdong'
                  CHECK (trangthailop IN ('hoatdong', 'ngung')),
    ngaytao       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ngaycapnhat   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    makhoa        VARCHAR(20) NOT NULL
                  REFERENCES khoa(makhoa) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE nguoidung (
    manguoidung   VARCHAR(20) PRIMARY KEY,
    tennguoidung  VARCHAR(150) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    matkhau       VARCHAR(255) NOT NULL,
    quyen         VARCHAR(20) NOT NULL
                  CHECK (quyen IN ('sinhvien', 'giangvien', 'quantrivien')),
    sdt           VARCHAR(15),
    url_anh       TEXT,
    trangthai     VARCHAR(20) NOT NULL DEFAULT 'hoatdong'
                  CHECK (trangthai IN ('hoatdong', 'khoa')),
    ngaytao       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ngaycapnhat   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    malop         VARCHAR(20)
                  REFERENCES lop(malop) ON UPDATE CASCADE ON DELETE SET NULL,
    makhoa        VARCHAR(20)
                  REFERENCES khoa(makhoa) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE hocky (
    mahocky      VARCHAR(20) PRIMARY KEY,
    tenhocky     VARCHAR(100) NOT NULL,
    namhoc       VARCHAR(20) NOT NULL,
    loaihk       VARCHAR(10) NOT NULL
                 CHECK (loaihk IN ('HK1', 'HK2', 'HK_He')),
    ngaybatdau   DATE NOT NULL,
    ngayketthuc  DATE NOT NULL,
    CONSTRAINT chk_hocky_ngay CHECK (ngayketthuc > ngaybatdau)
);

CREATE TABLE hocphan (
    mahocphan    VARCHAR(30) PRIMARY KEY,
    tenhocphan   VARCHAR(200) NOT NULL,
    mota         TEXT,
    makhoa       VARCHAR(20) NOT NULL
                 REFERENCES khoa(makhoa) ON UPDATE CASCADE ON DELETE RESTRICT,
    mahocky      VARCHAR(20) NOT NULL
                 REFERENCES hocky(mahocky) ON UPDATE CASCADE ON DELETE RESTRICT,
    magiangvien  VARCHAR(20) NOT NULL
                 REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE dangkyhocphan (
    masv       VARCHAR(20) NOT NULL
               REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE CASCADE,
    mahocphan  VARCHAR(30) NOT NULL
               REFERENCES hocphan(mahocphan) ON UPDATE CASCADE ON DELETE CASCADE,
    PRIMARY KEY (masv, mahocphan)
);

-- 2. NHÓM KHẢO SÁT (3 bảng)

CREATE TABLE bocauhoi (
    maboch   SERIAL PRIMARY KEY,
    tenboch  VARCHAR(200) NOT NULL,
    mota     TEXT,
    ngaytao  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cauhoi (
    macauhoi   SERIAL PRIMARY KEY,
    maboch     INT NOT NULL
               REFERENCES bocauhoi(maboch) ON DELETE CASCADE,
    phan       VARCHAR(150) NOT NULL,
    nhomch     VARCHAR(200),
    kyhieuch   VARCHAR(20) NOT NULL,
    noidungch  TEXT NOT NULL,
    loaich     VARCHAR(20) NOT NULL
               CHECK (loaich IN ('dongy', 'thoiluong', 'tuluan')),
    batbuoc    BOOLEAN NOT NULL DEFAULT TRUE,
    thutuch    INT NOT NULL
);

CREATE TABLE dotkhaosat (
    madotks      SERIAL PRIMARY KEY,
    tendotks     VARCHAR(200) NOT NULL,
    mota         TEXT,
    tgbatdau     TIMESTAMP NOT NULL,
    tgketthuc    TIMESTAMP NOT NULL,
    trangthai    VARCHAR(20) NOT NULL DEFAULT 'nhap'
                 CHECK (trangthai IN ('nhap', 'lenlich', 'dangmo', 'dadong')),
    thoidiemtao  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    mahocky      VARCHAR(20) NOT NULL
                 REFERENCES hocky(mahocky) ON UPDATE CASCADE ON DELETE RESTRICT,
    maboch       INT NOT NULL
                 REFERENCES bocauhoi(maboch) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_dotks_thoigian CHECK (tgketthuc > tgbatdau),
    CONSTRAINT uq_dotks_ten_hocky UNIQUE (tendotks, mahocky)
);

-- 3. NHÓM PHẢN HỒI & PHÂN TÍCH NLP (6 bảng)

CREATE TABLE phanhoi (
    maphanhoi          SERIAL PRIMARY KEY,
    masv               VARCHAR(20) NOT NULL
                       REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE RESTRICT,
    mahocphan          VARCHAR(30) NOT NULL
                       REFERENCES hocphan(mahocphan) ON UPDATE CASCADE ON DELETE RESTRICT,
    madotks            INT NOT NULL
                       REFERENCES dotkhaosat(madotks) ON DELETE RESTRICT,
    trangthaiphieu     VARCHAR(20) NOT NULL DEFAULT 'da_gui'
                       CHECK (trangthaiphieu IN ('nhap', 'da_gui')),
    thoigiangui        TIMESTAMP,
    trangthaiphantich  VARCHAR(20) NOT NULL DEFAULT 'chua_phan_tich'
                       CHECK (trangthaiphantich IN ('chua_phan_tich', 'da_phan_tich', 'loi')),
    CONSTRAINT uq_phanhoi_sv_hp_dot UNIQUE (masv, mahocphan, madotks)
);

CREATE TABLE cautraloi (
    macautraloi     SERIAL PRIMARY KEY,
    maphanhoi       INT NOT NULL
                    REFERENCES phanhoi(maphanhoi) ON DELETE CASCADE,
    macauhoi        INT NOT NULL
                    REFERENCES cauhoi(macauhoi) ON DELETE RESTRICT,
    diem            SMALLINT CHECK (diem BETWEEN 1 AND 5),
    noidungvanban   TEXT,
    noidung_daxuly  TEXT,
    CONSTRAINT uq_cautraloi_ph_ch UNIQUE (maphanhoi, macauhoi)
);

CREATE TABLE danhmuc_camxuc (
    macamxuc   SERIAL PRIMARY KEY,
    tencamxuc  VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE danhmuc_chude (
    machude   SERIAL PRIMARY KEY,
    tenchude  VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE ketqua_camxuc (
    makq              SERIAL PRIMARY KEY,
    macautraloi       INT NOT NULL UNIQUE
                      REFERENCES cautraloi(macautraloi) ON DELETE CASCADE,
    macamxuc          INT NOT NULL
                      REFERENCES danhmuc_camxuc(macamxuc) ON DELETE RESTRICT,
    dotincay          NUMERIC(5, 4) NOT NULL
                      CHECK (dotincay >= 0 AND dotincay <= 1),
    thoigianphantich  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cautraloi_chude (
    macautraloi  INT NOT NULL
                 REFERENCES cautraloi(macautraloi) ON DELETE CASCADE,
    machude      INT NOT NULL
                 REFERENCES danhmuc_chude(machude) ON DELETE RESTRICT,
    dotincay     NUMERIC(5, 4) NOT NULL
                 CHECK (dotincay >= 0 AND dotincay <= 1),
    PRIMARY KEY (macautraloi, machude)
);

-- 4. NHÓM HỖ TRỢ & THÔNG BÁO (2 bảng)

CREATE TABLE yeucauhotro (
    mayc            SERIAL PRIMARY KEY,
    loaiyc          VARCHAR(100) NOT NULL,
    tieudeyc        VARCHAR(200) NOT NULL,
    noidungyc       TEXT NOT NULL,
    thoidiemyc      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    trangthaixuly   VARCHAR(20) NOT NULL DEFAULT 'cho_xu_ly'
                    CHECK (trangthaixuly IN ('cho_xu_ly', 'dang_xu_ly', 'da_xu_ly')),
    thoidiemxuly    TIMESTAMP,
    noidungphanhoi  TEXT,
    masv            VARCHAR(20) NOT NULL
                    REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE CASCADE,
    maadmin         VARCHAR(20)
                    REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE thongbao (
    matb          SERIAL PRIMARY KEY,
    tieudetb      VARCHAR(200) NOT NULL,
    noidungtb     TEXT NOT NULL,
    thoidiemtb    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    doituongnhan  VARCHAR(20) NOT NULL DEFAULT 'tatca'
                  CHECK (doituongnhan IN ('tatca', 'sinhvien', 'giangvien', 'canhan')),
    trangthai     VARCHAR(20) NOT NULL DEFAULT 'hienthi'
                  CHECK (trangthai IN ('hienthi', 'an')),
    nguoitao      VARCHAR(20) NOT NULL
                  REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE RESTRICT,
    manguoinhan   VARCHAR(20)
                  REFERENCES nguoidung(manguoidung) ON UPDATE CASCADE ON DELETE CASCADE
);

-- 5. INDEX HỖ TRỢ TRUY VẤN THỐNG KÊ NHANH

CREATE INDEX idx_nguoidung_quyen        ON nguoidung(quyen);
CREATE INDEX idx_hocphan_hocky          ON hocphan(mahocky);
CREATE INDEX idx_hocphan_giangvien      ON hocphan(magiangvien);
CREATE INDEX idx_phanhoi_dotks          ON phanhoi(madotks);
CREATE INDEX idx_phanhoi_hocphan        ON phanhoi(mahocphan);
CREATE INDEX idx_phanhoi_trangthai      ON phanhoi(trangthaiphantich);
CREATE INDEX idx_phanhoi_trangthaiphieu ON phanhoi(trangthaiphieu);
CREATE INDEX idx_cautraloi_phanhoi      ON cautraloi(maphanhoi);

-- 6. DỮ LIỆU KHỞI TẠO CHO DANH MỤC CẢM XÚC & CHỦ ĐỀ (NLP)

INSERT INTO danhmuc_camxuc (tencamxuc) VALUES
    ('Tích cực'),
    ('Trung tính'),
    ('Tiêu cực');

INSERT INTO danhmuc_chude (tenchude) VALUES
    ('Phương pháp giảng dạy'),
    ('Nội dung học phần'),
    ('Tài liệu học tập'),
    ('Kiểm tra và đánh giá'),
    ('Khối lượng học tập'),
    ('Tác phong và hỗ trợ sinh viên'),
    ('Khác');
