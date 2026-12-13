# Product

<!-- impeccable:product-schema 1 -->

## Platform

Web responsive.

## Users

- Hội viên EIU dùng email @eiu.edu.vn để quản lý hồ sơ cá nhân, xem việc cần làm, ứng tuyển vào đơn vị, tham gia hoạt động và xem GCN. Sổ tay phấn đấu Sinh viên 5 tốt là nơi lưu minh chứng riêng tư.
- Chủ tịch và hai Phó Chủ tịch dùng tài khoản công vụ cá nhân để điều phối, phê duyệt theo phân công và theo dõi nhiệm vụ.
- Văn phòng, Tuyên giáo, Phong trào, Tổ chức và Xây dựng Hội cùng các cơ sở Hội dùng tài khoản của đơn vị để xử lý nghiệp vụ được giao.
- Người đọc công khai theo dõi tin tức, văn bản, sự kiện và tra cứu GCN.

## Product Purpose

Hồ sơ Hội viên, E-Office và cổng công khai dùng chung tiến trình nghiệp vụ để nội dung hoặc kết quả đi từ đơn vị xử lý tới đúng người nhận. Tổng quan E-Office đặt việc đến hạn, hồ sơ và ticket cần phản hồi lên trước lịch sắp tới. Mỗi tài khoản nhìn thấy nghiệp vụ của mình.

## Capabilities and Constraints

Đợt hiện tại là bản mẫu duyệt giao diện và luồng bằng dữ liệu giả lập. Phiên Hội viên và phiên E-Office tách riêng. Nội dung công khai đi qua trình, duyệt và công bố. Quy trình GCN và danh hiệu ghi nhận quyết định bởi Chủ tịch sau bước duyệt. Tài khoản cơ sở dùng chung ghi thao tác theo danh tính đơn vị. Xem docs/04_EOFFICE_SPEC.md.

## Brand Commitments

- **Tên đơn vị chính thức:** Ban Chấp hành Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông (Khóa II, Nhiệm kỳ 2026 – 2028).
- **Tên đối ngoại tiếng Anh:** Student Association (sử dụng nhất quán trên thanh nhận diện logo và chân trang).
- **Khẩu hiệu hành động nhiệm kỳ:** *“Trí sáng - Đồng tâm - Vươn tầm - Cất cánh”*.
- **Hệ Thống Màu Nhận diện (Chromatic Architecture):**
  - EIU Institutional Navy: `#133F68` (Màu xương sống), `#144069` (Dropdown), `#02294E` (Hero tối).
  - HSV Signature Youth Blue: `#0054A6` (Xanh Hội Sinh viên), `#00BCFF` (Cyan Điểm nhấn / Badge).
  - EIU Academic Gold: `#A68556` (Vàng đồng học thuật EIU), `#DED1BE` (Chữ trên nền tối).
  - EIU Crimson & Accent: `#C10230` (Đỏ đô EIU), `#FCB900` (Vàng hổ phách active).
- **Bộ 3 Phông chữ Chuẩn mực:**
  - `Montserrat`: Dành cho Heading, Main Menu và nút CTA chính.
  - `Be Vietnam Pro`: Dành cho toàn bộ nội dung đọc, văn bản, biểu mẫu tác nghiệp và bảng dữ liệu.
  - `Crimson Text`: Dành cho Chân trang học thuật, số hiệu văn bản pháp lý (`28/QĐ-HSV`), MSSV 10 số và các chỉ số KPI.
- **Quy chuẩn Hình học:**
  - Góc vuông kiến trúc `0px` (`rounded-none`) cho Thẻ, Ảnh bìa, Dropdown, Menu dọc và Bảng dữ liệu.
  - Bo góc `3px – 4px` (`rounded`) cho Ô nhập liệu và Nút biểu mẫu.
  - Bo tròn `9999px` (`rounded-full`) cho Nút chuyển Tab và Chip lọc nhanh.

## Evidence on Hand

- **Bộ Văn bản Pháp lý & Thiết kế Gốc:** Các tệp đặc tả chi tiết trong thư mục gốc và `/docs`: `DESIGN.md`, `01_PRD.md`, `02_DESIGN_SYSTEM.md`, `03_DATABASE_SCHEMA.md`, `GEMINI_RULES.md`.
- **Dữ liệu Cơ cấu Tổ chức Khóa II:** Dữ liệu chuẩn xác của 15 đ/c BCH, 05 đ/c BKT, 03 Ban Chuyên môn, 25 Chi hội (4 Khoa: BBS, SET, CIT, SNS) và 30 Câu lạc bộ – Đội – Nhóm tại `src/data/mock-data.ts`.
- **Tài nguyên Hình ảnh & Logo:** Tệp logo trường EIU và biểu trưng Hội Sinh viên Đại hội II trong thư mục `/public/images/`.

## Product Principles

1. **Clean Corporate First (Hành chính – Chuyên nghiệp Học thuật):** Đề cao tính chuẩn mực, trang trọng và nghiêm cẩn của một cơ sở giáo dục đại học quốc tế kết hợp phong cách làm việc công vụ hiện đại; không lạm dụng hoạt họa hoặc màu sắc sặc sỡ ngoài quy chuẩn.
2. **Zero Redundancy (Tinh gọn – Không Trùng lặp):** Mỗi thông tin chỉ xuất hiện đúng một lần ở nơi có giá trị nhất. Khối thẻ sử dụng Architectural Graphic Header để truyền tải chỉ số định lượng thay vì in lặp lại tiêu đề.
3. **Legal Rigor & SLA Compliance (Chuẩn xác Pháp lý & Kỷ luật SLA):** Mọi quy trình thẩm định, tính điểm, xét duyệt và xuất văn bản đều bám sát tuyệt đối các điều khoản văn bản pháp lý ban hành; đồng hồ đếm ngược SLA 07 ngày làm việc đảm bảo quyền lợi kịp thời của sinh viên.
4. **Nhận diện phạm vi tác nghiệp:** Hiển thị tài khoản hiện hành và cung cấp chức năng theo trách nhiệm của người giữ chức vụ hoặc đơn vị.

## Accessibility & Inclusion

- Tuân thủ tiêu chuẩn tiếp cận **WCAG 2.1 AA**:
  - Đảm bảo tỷ lệ tương phản tối thiểu 4.5:1 cho văn bản thông thường và 3:1 cho tiêu đề lớn trên nền Navy/Trắng.
  - Đường dẫn nhảy thẳng tới nội dung chính (`Skip-to-Content`) trên mọi trang.
  - Vùng tương tác cảm ứng tối thiểu 40px × 40px cho các nút bấm trên giao diện di động.
  - Gắn đầy đủ các thuộc tính trợ năng ngữ nghĩa ARIA (`aria-label`, `aria-expanded`, `aria-controls`, `role="tablist"`).
- Cơ chế linh hoạt phục vụ sinh viên khuyết tật theo Quyết định 41/QĐ-HSV trong tiêu chuẩn xét chọn "Sinh viên 5 Tốt".

