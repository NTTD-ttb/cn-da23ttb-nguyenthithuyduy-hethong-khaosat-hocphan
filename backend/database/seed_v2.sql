-- =====================================================================
-- DỮ LIỆU MẪU KHỞI TẠO CHO HỆ THỐNG KHẢO SÁT HỌC PHẦN
-- (Chạy sau khi đã tạo 17 bảng trong database db_khaosathocphan)
-- =====================================================================

-- 1. Bảng KHOA
INSERT INTO khoa (makhoa, tenkhoa, trangthai) VALUES
    ('CNTT', 'Khoa Công nghệ thông tin', 'hoatdong'),
    ('DTVT', 'Khoa Điện - Điện tử', 'hoatdong');

-- 2. Bảng LOP
INSERT INTO lop (malop, tenlop, trangthailop, makhoa) VALUES
    ('DA23TTB', 'Đại học Công nghệ thông tin B - Khóa 2023', 'hoatdong', 'CNTT'),
    ('DA23TTD', 'Đại học Công nghệ thông tin D - Khóa 2023', 'hoatdong', 'CNTT'),
    ('DA23DT',  'Đại học Kỹ thuật Điện tử - Khóa 2023', 'hoatdong', 'DTVT');

-- 3. Bảng NGUOIDUNG (1 Quản trị viên, 2 Giảng viên, 3 Sinh viên)
-- Lưu ý: Cột matkhau đang để chuỗi mẫu '123456', khi làm chức năng đăng nhập FastAPI
-- bạn nhớ mã hóa bằng bcrypt/passlib rồi cập nhật lại.
INSERT INTO nguoidung (manguoidung, tennguoidung, email, matkhau, quyen, sdt, trangthai, malop, makhoa) VALUES
    ('ADMIN01',   'Quản trị viên Hệ thống', 'admin@tvu.edu.vn',       '123456', 'quantrivien', '0901000001', 'hoatdong', NULL,      NULL),
    ('GV001',     'TS. Nguyễn Nhứt Lam',    'nnlam@tvu.edu.vn',       '123456', 'giangvien',   '0901000002', 'hoatdong', NULL,      'CNTT'),
    ('GV002',     'ThS. Trần Minh Hoàng',   'tmhoang@tvu.edu.vn',     '123456', 'giangvien',   '0901000003', 'hoatdong', NULL,      'CNTT'),
    ('110123081', 'Nguyễn Thị Thúy Duy',    '110123081@st.tvu.edu.vn','123456', 'sinhvien',    '0901000004', 'hoatdong', 'DA23TTB', 'CNTT'),
    ('110123082', 'Huỳnh Lê Ngọc Trinh',    '110123082@st.tvu.edu.vn','123456', 'sinhvien',    '0901000005', 'hoatdong', 'DA23TTB', 'CNTT'),
    ('110123083', 'Lê Tấn Dư',              '110123083@st.tvu.edu.vn','123456', 'sinhvien',    '0901000006', 'hoatdong', 'DA23TTD', 'CNTT');

-- 4. Bảng HOCKY
INSERT INTO hocky (mahocky, tenhocky, namhoc, loaihk, ngaybatdau, ngayketthuc) VALUES
    ('HK2_2025_2026', 'Học kỳ II', '2025-2026', 'HK2', '2026-01-19', '2026-06-15'),
    ('HK1_2026_2027', 'Học kỳ I',  '2026-2027', 'HK1', '2026-09-07', '2027-01-31');

-- 5. Bảng HOCPHAN (Minh họa cùng tên Xử lý ảnh nhưng khác mã cho DA23TTB và DA23TTD)
INSERT INTO hocphan (mahocphan, tenhocphan, mota, makhoa, mahocky, magiangvien) VALUES
    ('XLA_DA23TTB',    'Xử lý ảnh số',                   'Học phần Xử lý ảnh lớp DA23TTB', 'CNTT', 'HK1_2026_2027', 'GV001'),
    ('XLA_DA23TTD',    'Xử lý ảnh số',                   'Học phần Xử lý ảnh lớp DA23TTD', 'CNTT', 'HK1_2026_2027', 'GV001'),
    ('PTTKHT_DA23TTB', 'Phân tích thiết kế hệ thống',    'Học phần PTTKHT lớp DA23TTB',    'CNTT', 'HK1_2026_2027', 'GV002'),
    ('LTW_DA23TTB',    'Lập trình Web',                  'Học phần Lập trình Web DA23TTB', 'CNTT', 'HK1_2026_2027', 'GV002');

-- 6. Bảng DANGKYHOCPHAN
INSERT INTO dangkyhocphan (masv, mahocphan) VALUES
    ('110123081', 'XLA_DA23TTB'),
    ('110123081', 'PTTKHT_DA23TTB'),
    ('110123081', 'LTW_DA23TTB'),
    ('110123082', 'XLA_DA23TTB'),
    ('110123082', 'PTTKHT_DA23TTB'),
    ('110123083', 'XLA_DA23TTD');

-- 7. Bảng BOCAUHOI (maboch = 1)
INSERT INTO bocauhoi (tenboch, mota) VALUES
    ('Bộ câu hỏi khảo sát học phần chuẩn HK1 2026-2027',
     'Gồm 4 phần: Hoạt động giảng dạy, Môn học & học liệu, Khối lượng học tập và Ý kiến đóng góp mở.');

-- 8. Bảng CAUHOI (Đầy đủ 24 câu Phần A, B, C, D)
INSERT INTO cauhoi (maboch, phan, nhomch, kyhieuch, noidungch, loaich, batbuoc, thutuch) VALUES
    -- PHẦN A - Nhóm I
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'I. Thông tin môn học & Chuẩn đầu ra học phần (Course Outline & CLOs)', '1.1',  'Giảng viên phổ biến Đề cương chi tiết, mục tiêu và Chuẩn đầu ra môn học (CLO) rõ ràng ngay từ đầu học kỳ.', 'dongy', TRUE, 1),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'I. Thông tin môn học & Chuẩn đầu ra học phần (Course Outline & CLOs)', '1.2',  'Giảng viên hướng dẫn đầy đủ, rõ ràng về nội dung môn học, tài liệu học tập và các quy định kiểm tra đánh giá.', 'dongy', TRUE, 2),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'I. Thông tin môn học & Chuẩn đầu ra học phần (Course Outline & CLOs)', '1.3',  'Giảng viên thực hiện giảng dạy theo đúng kế hoạch/thời khóa biểu và quy định chuyên môn của nhà trường.', 'dongy', TRUE, 3),

    -- PHẦN A - Nhóm II
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'II. Phương pháp giảng dạy & Thúc đẩy học tập tích cực (Teaching & Active Learning)', '1.4', 'Phương pháp giảng dạy đa dạng, thu hút và kích thích tư duy chủ động, phản biện của sinh viên.', 'dongy', TRUE, 4),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'II. Phương pháp giảng dạy & Thúc đẩy học tập tích cực (Teaching & Active Learning)', '1.5', 'Giảng viên hướng dẫn sinh viên phương pháp tự học, tự nghiên cứu và rèn luyện kỹ năng giải quyết vấn đề.', 'dongy', TRUE, 5),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'II. Phương pháp giảng dạy & Thúc đẩy học tập tích cực (Teaching & Active Learning)', '1.6', 'Giảng viên ứng dụng hiệu quả công nghệ thông tin, hệ thống TMS/LMS và các công cụ hỗ trợ dạy học hiện đại.', 'dongy', TRUE, 6),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'II. Phương pháp giảng dạy & Thúc đẩy học tập tích cực (Teaching & Active Learning)', '1.7', 'Giảng viên chú trọng kết hợp rèn luyện kỹ năng mềm (làm việc nhóm, thuyết trình, giao tiếp) trong quá trình học tập.', 'dongy', TRUE, 7),

    -- PHẦN A - Nhóm III
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'III. Kiểm tra, Đánh giá & Phản hồi kết quả (Assessment & Timely Feedback)', '1.8',  'Các hình thức kiểm tra, đánh giá (quá trình, giữa kỳ, thi kết thúc) phù hợp với Chuẩn đầu ra (CLO) của môn học.', 'dongy', TRUE, 8),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'III. Kiểm tra, Đánh giá & Phản hồi kết quả (Assessment & Timely Feedback)', '1.9',  'Tiêu chí đánh giá, thang điểm/rubric chấm điểm được công khai minh bạch và áp dụng công bằng.', 'dongy', TRUE, 9),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'III. Kiểm tra, Đánh giá & Phản hồi kết quả (Assessment & Timely Feedback)', '1.10', 'Giảng viên công bố kết quả và cung cấp nhận xét/góp ý kịp thời giúp sinh viên nhận biết điểm mạnh, điểm yếu để cải thiện.', 'dongy', TRUE, 10),

    -- PHẦN A - Nhóm IV
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'IV. Tác phong, Thái độ & Hỗ trợ sinh viên (Professionalism & Student Support)', '1.11', 'Giảng viên thể hiện sự nhiệt tình, trách nhiệm và tâm huyết trong quá trình giảng dạy.', 'dongy', TRUE, 11),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'IV. Tác phong, Thái độ & Hỗ trợ sinh viên (Professionalism & Student Support)', '1.12', 'Giảng viên sẵn sàng giải đáp thắc mắc, tư vấn và hỗ trợ sinh viên trong và ngoài giờ lên lớp.', 'dongy', TRUE, 12),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'IV. Tác phong, Thái độ & Hỗ trợ sinh viên (Professionalism & Student Support)', '1.13', 'Giảng viên có thái độ tôn trọng, công bằng, lắng nghe và ứng xử chuẩn mực với sinh viên.', 'dongy', TRUE, 13),
    (1, 'PHẦN A. ĐÁNH GIÁ HOẠT ĐỘNG GIẢNG DẠY CỦA GIẢNG VIÊN', 'IV. Tác phong, Thái độ & Hỗ trợ sinh viên (Professionalism & Student Support)', '1.14', 'ĐÁNH GIÁ CHUNG: Mức độ hài lòng tổng thể của bạn đối với hoạt động giảng dạy của giảng viên.', 'dongy', TRUE, 14),

    -- PHẦN B
    (1, 'PHẦN B. ĐÁNH GIÁ VỀ MÔN HỌC VÀ HỌC LIỆU', 'Nội dung khảo sát môn học và học liệu', '2.1', 'Giáo trình, bài giảng và tài liệu tham khảo của môn học cập nhật, hữu ích và dễ dàng truy cập.', 'dongy', TRUE, 15),
    (1, 'PHẦN B. ĐÁNH GIÁ VỀ MÔN HỌC VÀ HỌC LIỆU', 'Nội dung khảo sát môn học và học liệu', '2.2', 'Bài tập, thảo luận, thực hành/tiểu luận/đồ án có tính thực tiễn và giúp củng cố kiến thức môn học.', 'dongy', TRUE, 16),
    (1, 'PHẦN B. ĐÁNH GIÁ VỀ MÔN HỌC VÀ HỌC LIỆU', 'Nội dung khảo sát môn học và học liệu', '2.3', 'Môn học cung cấp cho sinh viên những kiến thức, kỹ năng hữu ích và cần thiết cho ngành học/nghề nghiệp tương lai.', 'dongy', TRUE, 17),
    (1, 'PHẦN B. ĐÁNH GIÁ VỀ MÔN HỌC VÀ HỌC LIỆU', 'Nội dung khảo sát môn học và học liệu', '2.4', 'ĐÁNH GIÁ CHUNG: Mức độ hài lòng tổng thể của bạn về nội dung và chất lượng của môn học.', 'dongy', TRUE, 18),

    -- PHẦN C
    (1, 'PHẦN C. ĐÁNH GIÁ KHỐI LƯỢNG / TẢI TRỌNG HỌC TẬP (STUDENT WORKLOAD)', NULL, '3.1', 'Thời lượng dành cho học lý thuyết', 'thoiluong', TRUE, 19),
    (1, 'PHẦN C. ĐÁNH GIÁ KHỐI LƯỢNG / TẢI TRỌNG HỌC TẬP (STUDENT WORKLOAD)', NULL, '3.2', 'Thời lượng dành cho thực hành', 'thoiluong', TRUE, 20),
    (1, 'PHẦN C. ĐÁNH GIÁ KHỐI LƯỢNG / TẢI TRỌNG HỌC TẬP (STUDENT WORKLOAD)', NULL, '3.3', 'Thời lượng dành cho tự học', 'thoiluong', TRUE, 21),
    (1, 'PHẦN C. ĐÁNH GIÁ KHỐI LƯỢNG / TẢI TRỌNG HỌC TẬP (STUDENT WORKLOAD)', NULL, '3.4', 'Thời lượng dành cho thực tập, thực tế (nếu có)', 'thoiluong', FALSE, 22),

    -- PHẦN D (Câu hỏi mở phục vụ phân tích NLP)
    (1, 'PHẦN D. Ý KIẾN ĐÓNG GÓP VÀ ĐỀ XUẤT CẢI TIẾN (CÂU HỎI MỞ)', NULL, '4.1', 'Những điểm bạn cảm thấy ấn tượng hoặc hài lòng nhất về môn học và phương pháp giảng dạy của giảng viên:', 'tuluan', FALSE, 23),
    (1, 'PHẦN D. Ý KIẾN ĐÓNG GÓP VÀ ĐỀ XUẤT CẢI TIẾN (CÂU HỎI MỞ)', NULL, '4.2', 'Những góp ý hoặc đề xuất cụ thể để giảng viên và Nhà trường cải tiến môn học tốt hơn trong các học kỳ sau:', 'tuluan', FALSE, 24);

-- 9. Bảng DOTKHAOSAT (Đợt khảo sát đang mở cho HK1 2026-2027)
INSERT INTO dotkhaosat (tendotks, mota, tgbatdau, tgketthuc, trangthai, mahocky, maboch) VALUES
    ('Đợt khảo sát học phần HK1 năm học 2026-2027',
     'Thu thập ý kiến đánh giá của sinh viên đối với các học phần kết thúc trong HK1 2026-2027.',
     '2026-12-15 08:00:00', '2027-01-31 23:59:59', 'dangmo', 'HK1_2026_2027', 1);

-- 10. Bảng THONGBAO
INSERT INTO thongbao (tieudetb, noidungtb, doituongnhan, trangthai, nguoitao, manguoinhan) VALUES
    ('Mở đợt khảo sát học phần HK1 2026-2027',
     'Sinh viên vui lòng hoàn thành khảo sát tất cả học phần đã đăng ký trước ngày 31/01/2027.',
     'sinhvien', 'hienthi', 'ADMIN01', NULL),
    ('Hướng dẫn xem báo cáo phân tích phản hồi',
     'Quý Giảng viên có thể theo dõi biểu đồ thống kê và kết quả phân tích cảm xúc sau khi đợt khảo sát đóng.',
     'giangvien', 'hienthi', 'ADMIN01', NULL);

-- 11. Bảng YEUCAUHOTRO
INSERT INTO yeucauhotro (loaiyc, tieudeyc, noidungyc, trangthaixuly, thoidiemxuly, noidungphanhoi, masv, maadmin) VALUES
    ('Lỗi kỹ thuật', 'Không hiển thị môn Lập trình Web',
     'Em đã đăng ký môn Lập trình Web HK1 nhưng chưa thấy hiện trong danh sách khảo sát.',
     'da_xu_ly', CURRENT_TIMESTAMP, 'Quản trị viên đã đồng bộ lại dữ liệu đăng ký học phần cho bạn.', '110123081', 'ADMIN01'),
    ('Góp ý hệ thống', 'Đề xuất xuất chứng nhận dạng PDF',
     'Mong nhà trường hỗ trợ tải file chứng nhận hoàn thành khảo sát ngay sau khi nộp xong.',
     'cho_xu_ly', NULL, NULL, '110123082', NULL);

-- 12. Dữ liệu mẫu 1 PHIẾU PHẢN HỒI ĐÃ NỘP (của SV 110123082 - chưa chạy NLP để bạn test nút Phân tích)
-- (SV 110123081 cố tình để chưa nộp để bạn tự test giao diện làm bài khảo sát)
INSERT INTO phanhoi (masv, mahocphan, madotks, trangthaiphieu, thoigiangui, trangthaiphantich) VALUES
    ('110123082', 'XLA_DA23TTB', 1, 'da_gui', CURRENT_TIMESTAMP, 'chua_phan_tich');

INSERT INTO cautraloi (maphanhoi, macauhoi, diem, noidungvanban) VALUES
    (1, 1,  5, NULL), (1, 2,  5, NULL), (1, 3,  4, NULL), (1, 4,  5, NULL),
    (1, 5,  4, NULL), (1, 6,  5, NULL), (1, 7,  4, NULL), (1, 8,  4, NULL),
    (1, 9,  5, NULL), (1, 10, 4, NULL), (1, 11, 5, NULL), (1, 12, 5, NULL),
    (1, 13, 5, NULL), (1, 14, 5, NULL), (1, 15, 4, NULL), (1, 16, 4, NULL),
    (1, 17, 5, NULL), (1, 18, 5, NULL), (1, 19, 3, NULL), (1, 20, 4, NULL),
    (1, 21, 3, NULL), (1, 22, 3, NULL),
    (1, 23, NULL, 'Thầy giảng bài rất nhiệt tình, dễ hiểu và có nhiều ví dụ thực hành OpenCV thực tế.'),
    (1, 24, NULL, 'Tài liệu slide trên LMS hơi cũ, mong thầy cập nhật thêm bài tập mẫu và tăng thêm giờ thực hành.');
