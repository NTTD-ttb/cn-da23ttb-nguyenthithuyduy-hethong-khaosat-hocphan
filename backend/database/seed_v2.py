r"""Xóa dữ liệu cũ và nạp lại dữ liệu mẫu từ `seed_v2.sql` vào `db_khaosathocphan`,
đồng thời mã hóa bcrypt cho cột `nguoidung.matkhau`.

Chạy từ thư mục gốc dự án:
    backend\.venv\Scripts\python.exe backend\database\seed_v2.py
"""

from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import text

from app.core.database import engine
from app.utils.security import hash_password

SQL_FILE = Path(__file__).resolve().parent / "seed_v2.sql"

TRUNCATE_SQL = """
TRUNCATE TABLE
    cautraloi_chude,
    ketqua_camxuc,
    cautraloi,
    phanhoi,
    yeucauhotro,
    thongbao,
    dotkhaosat,
    cauhoi,
    bocauhoi,
    dangkyhocphan,
    hocphan,
    hocky,
    nguoidung,
    lop,
    khoa
RESTART IDENTITY CASCADE;
"""


def reset_and_seed() -> None:
    sql_content = SQL_FILE.read_text(encoding="utf-8")
    pw_hash = hash_password("123456")

    with engine.begin() as conn:
        # 1. Xóa sạch dữ liệu cũ & reset sequence ID (giữ nguyên danhmuc_camxuc & danhmuc_chude)
        conn.execute(text(TRUNCATE_SQL))

        # 2. Thực thi toàn bộ script SQL dữ liệu mẫu
        raw_conn = conn.connection
        with raw_conn.cursor() as cur:
            cur.execute(sql_content)

        # 3. Mã hóa bcrypt cho toàn bộ mật khẩu người dùng
        conn.execute(
            text("UPDATE nguoidung SET matkhau = :pw_hash"),
            {"pw_hash": pw_hash},
        )

    print("Đã xóa dữ liệu cũ, nạp thành công seed_v2.sql và mã hóa bcrypt mật khẩu ('123456')!")


if __name__ == "__main__":
    reset_and_seed()
