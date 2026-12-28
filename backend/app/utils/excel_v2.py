"""Tiện ích đọc file Excel/CSV và sinh file Excel mẫu (.xlsx)."""

import csv
import io
import unicodedata
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill


def _clean_header(value: object) -> str:
    return unicodedata.normalize("NFC", str(value or "")).strip().lower()


def pick_col(row: dict[str, str], aliases: list[str]) -> str:
    """Lấy giá trị cột theo danh sách tên cột tiếng Việt hoặc tên kỹ thuật."""
    for key in aliases:
        norm = _clean_header(key)
        if norm in row and row[norm] != "":
            return row[norm]
    return ""


def _clean_cell(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def parse_spreadsheet(file_bytes: bytes, filename: str) -> list[dict[str, str]]:
    """Đọc file .xlsx hoặc .csv thành list[dict] với khóa header viết thường đã strip."""
    lower_name = (filename or "").lower()

    if lower_name.endswith(".csv"):
        try:
            text = file_bytes.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = file_bytes.decode("latin-1")
        reader = csv.DictReader(io.StringIO(text))
        rows: list[dict[str, str]] = []
        for raw_row in reader:
            cleaned = {
                _clean_header(k): _clean_cell(v)
                for k, v in raw_row.items()
                if k is not None
            }
            if any(cleaned.values()):
                rows.append(cleaned)
        return rows

    if lower_name.endswith(".xlsx") or lower_name.endswith(".xlsm"):
        wb = load_workbook(io.BytesIO(file_bytes), data_only=True, read_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        wb.close()
        if not all_rows:
            return []
        headers = [_clean_header(h) for h in all_rows[0]]
        rows = []
        for raw_row in all_rows[1:]:
            cleaned = {}
            for idx, h in enumerate(headers):
                if not h:
                    continue
                val = raw_row[idx] if idx < len(raw_row) else None
                cleaned[h] = _clean_cell(val)
            if any(cleaned.values()):
                rows.append(cleaned)
        return rows

    raise ValueError("Chỉ hỗ trợ file định dạng .xlsx hoặc .csv.")


def build_xlsx_template(headers: list[str], sample_rows: list[list[object]]) -> bytes:
    """Sinh file .xlsx mẫu có định dạng tiêu đề rõ ràng."""
    wb = Workbook()
    ws = wb.active
    ws.title = "MauImport"

    header_fill = PatternFill(start_color="167A59", end_color="167A59", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    ws.append(headers)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        ws.column_dimensions[cell.column_letter].width = max(18, len(headers[col_idx - 1]) + 6)

    for row in sample_rows:
        ws.append(row)

    buf = io.BytesIO()
    wb.save(buf)
    wb.close()
    return buf.getvalue()
