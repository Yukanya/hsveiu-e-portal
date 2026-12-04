# ĐẶC TẢ KIẾN TRÚC VÀ NGHIỆP VỤ E-OFFICE HỘI SINH VIÊN EIU (MASTER SPECIFICATION)

**Mã tài liệu:** `DOCS-04-EOFFICE-SPEC`  
**Phiên bản:** `2.0 (Tái thiết kế Toàn diện — Developer-Ready)`  
**Dự án:** Hệ thống Thông tin Điện tử và E-Office Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông (HSV EIU Portal)  
**Đơn vị chủ quản:** Ban Chấp hành Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông (Khóa II, Nhiệm kỳ 2026 – 2028)  
**Kiến trúc sư trưởng / Chủ nhiệm dự án:** Đ/c Trương Châu Phước Lộc – Chủ tịch Hội Sinh viên Trường  
**Phạm vi áp dụng:** Phân vùng Tác nghiệp Nội bộ `(workspace)` tại đường dẫn `/workspace`, đồng bộ hai chiều với Khu vực Công khai `(public)` và Hồ sơ Hội viên `(student-portal)`  
**Tài liệu gốc đối chiếu bắt buộc:** `GEMINI_RULES.md`, `DESIGN.md`, `docs/01_PRD.md`, `docs/02_DESIGN_SYSTEM.md`, `docs/03_DATABASE_SCHEMA.md`

---

## MỤC LỤC TỔNG QUÁT

1. [Chương 1 — Tổng quan, Cơ sở Pháp lý và Ràng buộc Loại trừ Tuyệt đối](#chương-1--tổng-quan-cơ-sở-pháp-lý-và-ràng-buộc-loại-trừ-tuyệt-đối)
2. [Chương 2 — Kiến trúc Ngữ cảnh Vai trò Động và Ma trận Phân quyền 08 Bậc](#chương-2--kiến-trúc-ngữ-cảnh-vai-trò-động-và-ma-trận-phân-quyền-08-bậc)
3. [Chương 3 — Đặc tả Chi tiết 08 Phân hệ Liên thông](#chương-3--đặc-tả-chi-tiết-08-phân-hệ-liên-thông)
   - [Phân hệ 1 — Bàn làm việc Cá nhân và Thông tin Điều hành](#phân-hệ-1--bàn-làm-việc-cá-nhân-và-thông-tin-điều-hành)
   - [Phân hệ 2 — Lịch Công tác Cá nhân hóa theo Tag (Smart Calendar)](#phân-hệ-2--lịch-công-tác-cá-nhân-hóa-theo-tag-smart-calendar)
   - [Phân hệ 3 — Trung tâm Xét duyệt Hồ sơ và Ticket Chuyên môn Hóa](#phân-hệ-3--trung-tâm-xét-duyệt-hồ-sơ-và-ticket-chuyên-môn-hóa)
   - [Phân hệ 4 — Quản lý Đầu việc (Kanban 04 Cột và Giao việc Đồng loạt)](#phân-hệ-4--quản-lý-đầu-việc-kanban-04-cột-và-giao-việc-đồng-loạt)
   - [Phân hệ 5 — Trạm Vận hành Sự kiện và QR Check-in Động](#phân-hệ-5--trạm-vận-hành-sự-kiện-và-qr-check-in-động)
   - [Phân hệ 6 — Hội họp Không giấy và Giám sát Ban Kiểm tra](#phân-hệ-6--hội-họp-không-giấy-và-giám-sát-ban-kiểm-tra)
   - [Phân hệ 7 — Văn thư Số 02 Hệ thống, Kho Hồ sơ Sự kiện và Wiki Tri thức](#phân-hệ-7--văn-thư-số-02-hệ-thống-kho-hồ-sơ-sự-kiện-và-wiki-tri-thức)
   - [Phân hệ 8 — Không gian Quản trị Cơ sở (Đơn vị của tôi)](#phân-hệ-8--không-gian-quản-trị-cơ-sở-đơn-vị-của-tôi)
4. [Chương 4 — Kiến trúc Cơ sở Dữ liệu, State Schema và Sơ đồ Định tuyến](#chương-4--kiến-trúc-cơ-sở-dữ-liệu-state-schema-và-sơ-đồ-định-tuyến)
5. [Chương 5 — 03 Phương án Thiết kế Giao diện Prototype](#chương-5--03-phương-án-thiết-kế-giao-diện-prototype)
6. [Chương 6 — Kịch bản Kiểm thử Liên thông và Tiêu chuẩn Nghiệm thu](#chương-6--kịch-bản-kiểm-thử-liên-thông-và-tiêu-chuẩn-nghiệm-thu)

---

## CHƯƠNG 1 — TỔNG QUAN, CƠ SỞ PHÁP LÝ VÀ RÀNG BUỘC LOẠI TRỪ TUYỆT ĐỐI

### 1.1. Tầm nhìn Tái thiết kế E-Office HSV EIU

E-Office Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông (HSV EIU) phiên bản 2.0 được tái kiến trúc từ mô hình tập hợp các trang quản trị rời rạc sang **Hệ điều hành Nội bộ Liên thông Khép kín (Unified Operations OS)** phục vụ trọn bộ bộ máy Khóa II (Nhiệm kỳ 2026 – 2028): **15 Ủy viên Ban Chấp hành**, **05 Ủy viên Ban Kiểm tra**, **03 Ban Chuyên môn và Văn phòng (`206.B06`)**, **08 Tiểu ban chuyên môn**, **25 Chi hội trực thuộc 04 Khoa**, **30 Câu lạc bộ** và **Đội Cộng tác viên Xung kích (`Đội CTVXK`)**.

Hệ thống giải quyết dứt điểm 04 điểm nghẽn thực tế của công tác Hội tại EIU:
1. **Đứt gãy giữa Phê duyệt Kế hoạch và Vận hành Thực địa:** Một kế hoạch sau khi được Ban Giám hiệu (BGH) phê duyệt phải tự động cấp số văn thư, ghi lịch, và mở khóa chuỗi Ticket chuyên môn (đăng `/su-kien`, đặt 08 phòng EIU, đặt ấn phẩm truyền thông, mượn thiết bị `206.B06`, điểm danh QR và cấp GCN) mà không phải nhập liệu lại nhiều lần.
2. **Quá tải Kiêm nhiệm Đa vị trí:** Phần lớn cán bộ chủ chốt HSV EIU kiêm nhiệm từ 02 đến 03 vị trí xuyên cấp (ví dụ vừa ở Ban Thư ký / Ban Kiểm tra, vừa phụ trách Ban chuyên môn / Cụm Khoa, vừa là Chi hội trưởng hoặc Chủ nhiệm CLB). E-Office thích ứng theo ngữ cảnh vai trò 1-chạm (`Context Switcher`) đồng thời cho phép gộp lịch và đầu việc của tất cả vai trò kiêm nhiệm khi cần.
3. **Thất lạc Tiến độ qua Tin nhắn Zalo Rời rạc:** Thay vì tạo thêm một ứng dụng chat khác, mọi trao đổi góp ý, trả sửa, gắn thẻ `@tag` và lịch sử phiên bản `v1 -> v2 -> v3` đều nằm dính liền bên trong từng Hồ sơ Kế hoạch, Ticket, Đầu việc và Phiên họp.
4. **Rủi ro Sai lệch Thể thức và Quy chế Pháp lý:** Khóa cứng nghiệp vụ theo 02 hệ thống văn bản (`hsv-external` và `eiu-internal`), quy tắc đặt tên tệp `YY.MM.DD [HSV] [{Số}-{Viết tắt}] {Trích yếu}.docx`, quy tắc duyệt Ngày tình nguyện trước 03 ngày và SLA 07 ngày làm việc (QĐ 28/QĐ-HSV), cơ chế chất vấn Điều 3.5 và họp định kỳ (QĐ 23/QĐ-HSV).

### 1.2. Cơ sở Pháp lý và Tài liệu Chuẩn hóa

| Mã văn bản / Tài liệu | Nội dung điều chỉnh cốt lõi được số hóa vào E-Office |
| :--- | :--- |
| **QĐ 23/QĐ-HSV** (04/8/2026) | Quy chế làm việc BCH HSV Trường Khóa II: Thẩm quyền BCH, BTK, Chủ tịch, Phó Chủ tịch; Quyền chất vấn của UV BCH (Điều 3 Khoản 5); Chế độ họp định kỳ BTK hàng tháng, BCH và giao ban cơ sở hàng quý (Điều 8); Trách nhiệm giám sát của Ban Kiểm tra (Điều 9, Điều 12). |
| **QĐ 24/QĐ-HSV** (04/8/2026) | Quy chế Văn phòng `206.B06` và 02 Ban Chuyên môn: Quyền quản lý phòng `206.B06`, con dấu Mộc, rà soát thể thức và ký thừa lệnh của Chánh VP / ký thay của Phó Chánh VP (Điều 3–4); Chức năng 02 mảng Ban TG-PT (Điều 5–8); Chức năng 05 Cụm trưởng và thẩm định nhân sự của Ban TC-XDH (Điều 9–12). |
| **TB 04/TB-HSV** (01/9/2026) | Bảng phân công nhân sự phụ trách các mảng công tác Khóa II (áp dụng chính xác danh bạ 20 nhân sự chủ chốt từ `src/data/mock-data.ts`). |
| **QĐ 28/QĐ-HSV** (01/9/2026) | Quy định cấp GCN và công nhận ngày tình nguyện: Xin chủ trương ngày TN trước tối thiểu 03 ngày (72 giờ) qua Trưởng Ban TC-XDH trình BTK (Điều 4); Phụ lục 1 xếp tăng dần theo MSSV 10 chữ số; SLA 07 ngày làm việc trừ T7, CN, ngày lễ (Điều 5–6); Phụ lục 2 mặc định hiển thị `(Đã ký)` kèm mã QR xác thực Quyết định. |
| **QĐ 09/QĐ-HSV** (sửa đổi 2026) và **QĐ 41/QĐ-HSV** (19/11/2026) | Quy định xét chọn danh hiệu "Sinh viên 5 tốt", "Sinh viên 5 tốt Tiêu biểu Toàn trường" (top 10%) và "Tập thể Sinh viên 5 tốt" (100% đăng ký, $\ge 30\%$ đạt, 0% kỷ luật); Bảng quy đổi ngày tình nguyện Phụ lục 2 (hệ số `×3 / ×2 / ×1` cho Công tác Đoàn – Hội; Hiến máu cố định `5.0 ngày/lần`); Xét duyệt 03 cấp. |
| **Sổ tay Sinh viên EIU 2026 – 2027** | Cấu trúc email `@eiu.edu.vn`, giải mã MSSV 10 chữ số, 04 Khoa chuyên ngành (`CIT` – `301.B10`, `BBS` – `104.B3`, `SET` – `303.B10`, `SNS` – `311.B10`), Khoa GDĐC (`309.B10`), Phòng CTSV (`101.B5`), EIU FabLab (`204.B11`), Văn phòng Đoàn – Hội (`Phòng 206, Tòa nhà B6`). |
| **Quy chuẩn Văn bản HSV EIU** | Phân biệt 02 hệ thống `hsv-external` và `eiu-internal`, 04 cấp ký `TM.` / `KT.` / `TL.`, Khung 4 / 5 / 6 chữ ký nội bộ EIU và định dạng tên file `YY.MM.DD [HSV] [{Số}-{Viết tắt}] {Trích yếu}.docx`. |

### 1.3. Ràng buộc Loại trừ Tuyệt đối (Strict Exclusions)

Mọi thiết kế giao diện, lược đồ cơ sở dữ liệu, API và mã nguồn triển khai E-Office **BẮT BUỘC** tuân thủ 04 lệnh cấm tuyệt đối sau đây:

> [!CAUTION]
> **1. BỎ HOÀN TOÀN NGHIỆP VỤ "LỊCH TRỰC VĂN PHÒNG 206.B06" (`DUTY_SHIFT`):**
> - Không tồn tại chức năng phân công, đăng ký, điểm danh hay duyệt ca trực Văn phòng `206.B06` ở bất kỳ phân hệ, lớp lịch, bảng cơ sở dữ liệu, mã enum hay vai trò RBAC nào.
> - Giá trị `'DUTY_SHIFT'` trong `office_requests.request_type` của tài liệu schema cũ (`docs/03_DATABASE_SCHEMA.md`) bị **bãi bỏ hoàn toàn** trong E-Office 2.0.
> - Phòng `206.B06` (Phòng 206, Tòa nhà B6) chỉ gắn với 04 nghiệp vụ thực tế: **(1)** Quản trị kho tài sản và mượn/trả thiết bị, **(2)** Sổ quản lý đóng dấu Mộc pháp lý, **(3)** Văn thư số, cấp Giấy giới thiệu và Công văn đối ngoại, và **(4)** Tiếp nhận, điều phối Ticket đặt 08 Phòng và Không gian EIU (trong đó `206.B06` là 01 trong 08 phòng họp chuẩn).

> [!CAUTION]
> **2. KHÔNG XÂY DỰNG PHÒNG CHAT RỜI (NO STANDALONE CHAT):**
> - Không tạo thanh chat trực tuyến, nhóm chat, hộp tin nhắn 1-1 hay kênh trò chuyện tự do nhằm tránh trùng lặp và phân mảnh giao tiếp với Zalo đang dùng hằng ngày.
> - Mọi trao đổi nghiệp vụ chỉ diễn ra dưới dạng **Bình luận gắn ngữ cảnh có `@tag`** trực tiếp bên trong Hồ sơ Kế hoạch, Ticket, Thẻ Đầu việc hoặc Phiên họp.

> [!CAUTION]
> **3. KHÔNG CHẤM ĐIỂM KPI TỰ ĐỘNG CHO CÁN BỘ TÌNH NGUYỆN (NO AUTOMATED OFFICER KPI SCORING):**
> - Cán bộ Hội Sinh viên EIU là lực lượng sinh viên tình nguyện; hệ thống **tuyệt đối không** tính điểm năng suất cá nhân, bảng xếp hạng KPI cán bộ hay điểm thưởng/phạt tự động trên đầu việc.
> - Hệ thống chỉ đo lường **trạng thái tuân thủ tiến độ hồ sơ (SLA 07 ngày QĐ 28)**, **tỷ lệ hoàn thành đầu việc theo tập thể/đơn vị**, và **thống kê chuyên cần dự họp định kỳ theo Quy chế QĐ 23** phục vụ giám sát công minh của Ban Kiểm tra.

> [!IMPORTANT]
> **4. QUY TẮC NGÔN NGỮ GIAO DIỆN TIẾNG VIỆT (KHÔNG DÙNG KÝ TỰ `&`):**
> - **Cấm tuyệt đối** sử dụng ký tự `&` trong mọi nhãn giao diện tiếng Việt (tên phân hệ, tiêu đề trang, tab, nút bấm, nhãn lọc, tiêu đề cột bảng, badge trạng thái, thông báo toast).
> - Luôn sử dụng từ **`và`** (ví dụ: `Bàn làm việc Cá nhân và Thông tin Điều hành`, `Văn thư Số và Kho Hồ sơ`, `Mượn và Trả Thiết bị`). Dấu gạch nối `–` chỉ dùng cho danh từ riêng cố định theo văn bản pháp lý (`Ban Tuyên giáo – Phong trào`, `Đoàn – Hội`, `CLB – Đội – Nhóm`).

### 1.4. Kế thừa Ngôn ngữ Thiết kế EIU × HSV (`DESIGN.md`)

E-Office tuân thủ 100% quy chuẩn thẩm mỹ **"70% Di sản Học thuật EIU × 30% Bản sắc Thanh niên HSV"**:
- **Hệ màu chuẩn:** Nền thanh ứng dụng `#02294E` (viền đáy vàng đồng `#A68556`), tiêu đề và cấu trúc chính `#133F68`, dropdown và thẻ nhấn phụ `#144069`, sắc xanh Hội Sinh viên `#0054A6`, điểm nhấn số `#00BCFF`, đỏ đô cảnh báo và trạng thái active `#C10230`, vàng hổ phách hành động `#FCB900`, cát học thuật `#A68556` / `#EAE3D2` / `#DED1BE`, xanh trạng thái mở và hoàn thành `#51803A`, hổ phách cảnh báo gần ngưỡng `#EEB31D`, nền bề mặt xen kẽ `#FFFFFF` và `#F5F5F5`.
- **03 Bộ phông chữ duy nhất:** `Montserrat` (`font-eiu-display` cho Heading, Nav, Badges, CTA), `Be Vietnam Pro` (`font-sans` cỡ nền `14px` cho biểu mẫu, bảng biểu, văn bản tiếng Việt), `Crimson Text` (`font-eiu-serif` thay thế hoàn toàn font Mono cho Số hiệu văn bản `28/QĐ-HSV`, MSSV 10 chữ số, Mã phòng `B11.202`, Mã đơn vị `25CNTT01`, chỉ số định lượng và chân trang).
- **Hình học kiến trúc:** Thẻ nội dung, bảng dữ liệu, drawer, dropdown dùng **`0px` (`rounded-none`)** hoặc **`2px` (`rounded-xs`)**; ô nhập liệu và nút tác nghiệp bảng dùng **`4px` (`rounded`)**; tab pill và bộ lọc dùng **`rounded-full`**.
- **Trợ năng và Chống chịu lỗi:** Độ tương phản WCAG 2.1 AA ($\ge 4.5:1$), vùng chạm mobile tối thiểu `44px × 44px`, tôn trọng `prefers-reduced-motion`, mọi tiêu đề/văn bản bọc `min-w-0 break-words` tránh tràn khung.

---

## CHƯƠNG 2 — KIẾN TRÚC NGỮ CẢNH VAI TRÒ ĐỘNG VÀ MA TRẬN PHÂN QUYỀN 08 BẬC

### 2.1. Kiến trúc Hợp nhất (Role-Context Adaptive Shell)

Thay vì tách hai phần mềm riêng cho Cấp Trường và Cơ sở Hội, E-Office vận hành trên **một vỏ ứng dụng hợp nhất duy nhất (`/workspace`)** tự động biến đổi giao diện, danh mục phân hệ và phạm vi dữ liệu dựa trên **Ngữ cảnh Vai trò đang chọn (`activePosition`)**.

```mermaid
flowchart LR
    AUTH["Đăng nhập Google OAuth<br/>@eiu.edu.vn"] --> RESOLVE["Đọc profiles + user_positions<br/>(Tất cả chức vụ kiêm nhiệm)"]
    RESOLVE --> CHECK{"Có ít nhất 01 vai trò<br/>từ Cấp 2 đến Cấp 6?"}
    CHECK -- "Không (Chỉ Cấp 1)" --> PORTAL["Điều hướng về<br/>Hồ sơ Hội viên (/portal)"]
    CHECK -- "Có" --> SHELL["Khởi chạy E-Office Shell (/workspace)<br/>với activePosition mặc định (isPrimary)"]
    SHELL --> SWITCH["Context Switcher 1-chạm trên Header"]
    SWITCH -- "Chọn vai trò Cấp Trường<br/>(Cấp 4A / 4B / 4C / 4D / 5 / 6)" --> SCHOOL_VIEW["Chế độ Điều hành Cấp Trường<br/>(Hàng đợi duyệt, Ban/Cụm, BKT, Văn thư)"]
    SWITCH -- "Chọn vai trò Cơ sở Hội<br/>(Cấp 3 / Cấp 2 của Chi hội, CLB, Đội)" --> UNIT_VIEW["Chế độ Quản trị Cơ sở Hội<br/>(Ưu tiên Phân hệ 8: Đơn vị của tôi)"]
```

#### Quy tắc Hành vi của Bộ chuyển Ngữ cảnh (`Context Switcher`)
1. **Chuyển đổi 1-chạm không đăng xuất:** Nằm cố định tại góc phải thanh Header `#02294E` của `WorkspaceShell`. Hiển thị rõ: `[Bậc quyền] Chức danh — Tên Đơn vị` (ví dụ: `[Cấp 6] Phó Chủ tịch, Trưởng Ban Kiểm tra — Thường trực BTK và BKT`, `[Cấp 4B] Trưởng Ban TC-XDH — Ban Tổ chức và Xây dựng Hội`, `[Cấp 3] Chi hội trưởng — Chi hội 25CNTT01`).
2. **Dải băng Xác nhận Ngữ cảnh (Active Context Ribbon):** Khi người dùng có từ 02 vai trò trở lên, thanh trạng thái mảnh ngay dưới Header hiển thị màu nhận diện ngữ cảnh (`#02294E` cho Cấp Trường, `#51803A` cho Cơ sở Hội) nhằm ngăn tuyệt đối lỗi duyệt nhầm hồ sơ bằng vai trò khác (ví dụ: không thể bấm nút duyệt Cấp 2 khi đang đứng ở ngữ cảnh Chi hội trưởng Cấp 3).
3. **Ngoại lệ Gộp Đa vai trò Có chủ đích (Multi-Role Aggregation Toggle):** Riêng tại **Phân hệ 1 (Bàn làm việc Cá nhân)** và **Phân hệ 2 (Smart Calendar)**, người dùng có công tắc chuyển đổi giữa:
   - `Theo vai trò đang chọn`: Chỉ lọc việc cần làm và lịch của `activePosition`.
   - `Gộp tất cả vai trò kiêm nhiệm của tôi`: Hợp nhất toàn bộ việc cần giải quyết và lịch của mọi `user_positions` thuộc tài khoản, gắn nhãn màu vai trò trên từng dòng; khi bấm vào 01 hồ sơ thuộc vai trò khác, hệ thống hỏi xác nhận 1-chạm `Chuyển sang ngữ cảnh [Vai trò X] để xử lý` và chuyển ngay không mất vị trí đang xem.
4. **Hồ sơ Kiêm nhiệm Thực tế Khóa II (Mẫu kiểm chuẩn từ `src/data/mock-data.ts`):**

| Cán bộ chủ chốt | Email `@eiu.edu.vn` | Các Ngữ cảnh Kiêm nhiệm trong `Context Switcher` |
| :--- | :--- | :--- |
| **Trương Châu Phước Lộc** | `loc.truongchau.cit23@eiu.edu.vn` | Cấp 6: Chủ tịch HSV Trường (BTK) • Cấp 5: Chủ tọa Kỳ họp BCH |
| **Nguyễn Như Quỳnh** | `quynh.nguyen.bbs24@eiu.edu.vn` | Cấp 6: Phó Chủ tịch Thường trực (BTK) • Cấp 4D: Tổng Thư ký Văn phòng `206.B06` • Cấp 3: Chi hội phó `24QTKD01` |
| **Trần Thị Thu Huyền** | `huyen.tranthi.cit25@eiu.edu.vn` | Cấp 6: Phó Chủ tịch (BTK) • Cấp 5: Trưởng Ban Kiểm tra • Cấp 4B: Trưởng Ban TC-XDH • Cấp 3: Chi hội trưởng `25CNTT01` |
| **Nguyễn Mai Gia Tường** | `tuong.nguyenmai.bbs23@eiu.edu.vn` | Cấp 6: Ủy viên BTK • Cấp 4C: Trưởng Ban TG-PT (Mảng Phong trào) • Cấp 3: Chủ nhiệm CLB Cộng đồng SV5T |
| **Phạm Thị Thanh Thủy** | `thuy.phamthi.sns25@eiu.edu.vn` | Cấp 6: Ủy viên BTK • Cấp 4B: Phó Ban TC-XDH (Cụm trưởng Cụm KHSK) • Cấp 3: Chi hội trưởng `25KHSK01` |
| **Đặng Trí Toàn** | `toan.dang.cit25@eiu.edu.vn` | Cấp 5: UV BCH, Phó Trưởng BKT • Cấp 4C: Trưởng Ban TG-PT (Mảng Tuyên giáo) • Cấp 3: Chi hội trưởng `25CNTT02` |
| **Nguyễn Mỹ Hạnh** | `hanh.nguyenmy@eiu.edu.vn` | Cấp 5: UV BCH • Cấp 4D: Chánh Văn phòng `206.B06` • Cấp 4B: Phó Ban TC-XDH (Cụm trưởng 30 CLB – Đội – Nhóm) |
| **Trần Nguyễn Quỳnh Trân** | `tran.trannguyen.cit25@eiu.edu.vn` | Cấp 5: Ủy viên Ban Kiểm tra • Cấp 4B: Phó Ban TC-XDH (Cụm trưởng Cụm CNTT) • Cấp 3: Chi hội phó `25CNTT01` |
| **Lê Thị Hải Yến** | `yen.lethi.bbs25@eiu.edu.vn` | Cấp 5: Ủy viên Ban Kiểm tra • Cấp 4D: Phó Chánh Văn phòng (Mảng Văn thư – Lưu trữ) • Cấp 3: Chi hội phó `25QTKD01` |
| **Phạm Thị Hồng Ngọc** | `ngoc.phamthi.bbs24@eiu.edu.vn` | Cấp 4D: Phó Chánh Văn phòng (Mảng Quản trị văn phòng) • Cấp 3: Chi hội trưởng `24QTKD01` |
| **Nguyễn Thanh Đạt** | `dat.nguyenthanh.set25@eiu.edu.vn` | Cấp 4C: Phó Ban TG-PT (Mảng Phong trào) • Cấp 3: Đội trưởng Đội CTV Xung kích (`DOI-CTVXK`) |

### 2.2. Định nghĩa 08 Bậc Phân quyền Chi tiết (08-Tier RBAC)

Hệ thống giữ nguyên 06 bậc gốc `system_role` (`role_level` 1–6) trong `profiles` để tương thích ngược với `/portal` và mở rộng chi tiết thành **08 phân bậc tác nghiệp E-Office (`eoffice_tier`)** gắn với từng bản ghi `user_positions`:

| STT | Mã phân bậc (`eoffice_tier`) | Ánh xạ `role_level` | Đối tượng áp dụng thực tế tại HSV EIU | Phạm vi dữ liệu (`Data Scope`) |
| :---: | :--- | :---: | :--- | :--- |
| **1** | `TIER_2_COLLABORATOR` | Cấp 2 (`collaborator`) | CTV Văn phòng, CTV các Ban, Ủy viên BCH Chi hội (2 đ/c), Ủy viên BCN CLB (2 đ/c), Chiến sĩ Đội CTVXK | Chỉ xem/tác nghiệp trên Đầu việc được giao, Trạm QR Check-in sự kiện được phân công, và Lịch có tag của mình / đơn vị mình. |
| **2** | `TIER_3_GRASSROOTS_EXEC` | Cấp 3 (`unit_leader`) | Thường trực Cơ sở Hội: Chi hội trưởng và 02 Chi hội phó (`25 Chi hội`); Chủ nhiệm và 02 Phó Chủ nhiệm (`30 CLB`); Đội trưởng và Đội phó (`Đội CTVXK`, các Đội/Nhóm) | Toàn quyền quản trị không gian `Đơn vị của tôi` (Phân hệ 8), tạo và gửi Kế hoạch và toàn bộ các loại Ticket cho đơn vị, Sơ duyệt Cấp 1 hồ sơ thi đua của đơn vị. |
| **3** | `TIER_4A_SUBTEAM` | Cấp 4 (`department_officer`, `subteam`) | Trưởng/Phó và Thành viên nòng cốt **08 Tiểu ban chuyên môn**: Design, Video, Photo (Tuyên giáo); Tài chính, Nội dung – Kịch bản, MC (Phong trào); Hậu cần – Sân khấu, Lễ tân – Khánh tiết – Văn thể mỹ (Đội CTVXK) | Truy cập bảng Kanban Tiểu ban, nhận phân công sản phẩm từ Ticket Truyền thông (Luồng 3.4) hoặc BTC Sự kiện, tải lên phiên bản sản phẩm `v1/v2`, điều phối hiện trường QR. |
| **4** | `TIER_4B_TCXDH_CLUSTER` | Cấp 4 (`department_officer`, `BAN-TCXDH`) | **Ban Tổ chức và Xây dựng Hội:** Trưởng ban (`Trần Thị Thu Huyền`) và **05 Phó ban kiêm Cụm trưởng** (`Trịnh Thị Phương Thùy` – QTKD, `Nguyễn Thanh Nhã` – KT, `Trần Nguyễn Quỳnh Trân` – CNTT, `Phạm Thị Thanh Thủy` – KHSK, `Nguyễn Mỹ Hạnh` – 30 CLB – Đội – Nhóm), cùng Cán bộ Ban | Góp ý nội dung song song Kế hoạch của các đơn vị trong Cụm; Trưởng Ban thẩm định chủ trương Ngày tình nguyện trước 03 ngày (QĐ 28); Thẩm định nhân sự kiện toàn và Kết nạp Hội viên (Luồng 3.6); Broadcast đầu việc theo Cụm; Xem tiến độ Tập thể SV5T toàn Cụm. |
| **5** | `TIER_4C_TGPT_WINGS` | Cấp 4 (`department_officer`, `BAN-TGPT`) | **Ban Tuyên giáo – Phong trào (tách quyền theo 02 Mảng):**<br>• *Mảng Tuyên giáo:* Trưởng mảng (`Đặng Trí Toàn`), 02 Phó ban (`Võ Chí Kiên`, `Liêu Gia Kỳ`), Cán bộ.<br>• *Mảng Phong trào:* Trưởng mảng (`Nguyễn Mai Gia Tường`), 02 Phó ban (`Nguyễn Thị Thùy Nhi`, `Nguyễn Thanh Đạt`), Cán bộ. | • *Mảng Tuyên giáo:* Tiếp nhận, phân công Tiểu ban và duyệt chuyên môn Ticket Truyền thông và Đặt Ấn phẩm (Luồng 3.4), quản trị CMS `/tin-tuc`.<br>• *Mảng Phong trào:* Tiếp nhận và setup Ticket Đăng tải Sự kiện `/su-kien` (Luồng 3.2), góp ý Kế hoạch phong trào, Thẩm định Cấp 2 hồ sơ SV5T và Thi đua (Luồng 3.6), điều phối Đội CTVXK. |
| **6** | `TIER_4D_OFFICE_206` | Cấp 4 (`department_officer`, `VP-HSV`) | **Văn phòng Hội Sinh viên `206.B06`:** Chánh Văn phòng (`Nguyễn Mỹ Hạnh`) ngang cấp Tổng Thư ký (`Nguyễn Như Quỳnh`); 02 Phó Chánh VP (`Lê Thị Hải Yến` – Văn thư Lưu trữ, `Phạm Thị Hồng Ngọc` – Quản trị VP); Cán bộ VP (`Lương Gia Hân` – Tài chính, `Đào Văn Thanh` – Quản trị VP) | Rà soát thể thức Chặng 3 Kế hoạch và theo dõi luồng BGH (Luồng 3.1); Kiểm tra danh sách Phụ lục 1 và soạn QĐ cấp GCN theo SLA 07 ngày (Luồng 3.3); Điều phối đối ngoại và duyệt chốt đặt 08 Phòng EIU, quản lý tài sản, sổ Mộc, Giấy giới thiệu (Luồng 3.5); Quản trị Sổ Văn thư 02 hệ thống và Kho Hồ sơ (Phân hệ 7). Chánh VP ký thừa lệnh `TL. BTK`; Phó Chánh VP ký thay `KT. Chánh VP`. |
| **7** | `TIER_5_BCH_BKT` | Cấp 5 (`executive_board`) | • **Ủy viên BCH (15 đ/c):** Tham gia họp BCH, biểu quyết, thực hiện quyền chất vấn (Điều 3.5 QĐ 23), xem báo cáo tổng hợp.<br>• **Ban Kiểm tra (05 đ/c, cờ `is_bkt_member = true`):** `Trần Thị Thu Huyền` (Trưởng BKT), `Đặng Trí Toàn` (Phó Trưởng BKT), `Nguyễn Thị Thùy Nhi`, `Trần Nguyễn Quỳnh Trân`, `Lê Thị Hải Yến`. | Toàn bộ UV BCH truy cập Phòng họp không giấy, chất vấn, biểu quyết và xem Lịch tổng thể/Văn bản nội bộ. Riêng 05 đồng chí có cờ `is_bkt_member = true` được mở khóa **Bảng Giám sát Ban Kiểm tra**, **Audit Log bất biến (chỉ đọc)** và **Hộp thư Đơn thư – Khiếu nại Bảo mật**. |
| **8** | `TIER_6_STANDING_BTK` | Cấp 6 (`standing_committee`) | **Thường trực Ban Thư ký (05 đ/c):** Chủ tịch (`Trương Châu Phước Lộc`), PCT Thường trực (`Nguyễn Như Quỳnh`), PCT kiêm Trưởng BKT (`Trần Thị Thu Huyền`), 02 UV BTK (`Nguyễn Mai Gia Tường`, `Phạm Thị Thanh Thủy`) | Phê duyệt cuối cùng mọi Kế hoạch (Chặng 4 và chuyển trạng thái `Đã được phê duyệt` sau BGH), duyệt Publish `/su-kien`, ký ban hành QĐ cấp GCN (kiểm soát không tự ký cho chính mình), duyệt xuất bản truyền thông, Chốt duyệt Cấp 3 SV5T và Thi đua, bật cờ ngoại lệ quy tắc 03 ngày QĐ 28, cấp quyền nhân sự (`user_positions`). *(Không được sửa/xóa Audit Log và không thấy danh tính người tố cáo mật nếu có xung đột lợi ích).* |

### 2.3. Ma trận Phân quyền Chi tiết trên 08 Phân hệ và 06 Luồng Hồ sơ

**Ký hiệu quyền:** `V` = Xem theo phạm vi • `V*` = Xem toàn trường • `C` = Tạo mới / Gửi đề xuất • `E` = Biên tập / Xử lý nghiệp vụ • `R` = Góp ý / Thẩm định / Rà soát • `A` = Phê duyệt / Chốt trạng thái • `S` = Ký ban hành (`TM.`/`KT.`/`TL.`) • `—` = Không truy cập.

| Phân hệ / Luồng nghiệp vụ | Cấp 2 (CTV/UV cơ sở) | Cấp 3 (Cơ sở) | Cấp 4A (Tiểu ban) | Cấp 4B (TC-XDH / Cụm) | Cấp 4C (TG-PT 2 Mảng) | Cấp 4D (VP `206.B06`) | Cấp 5 (BCH / BKT) | Cấp 6 (BTK) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **P1. Bàn làm việc và Chỉ đạo Nội bộ** | V (đọc) | V (đọc) | V (đọc) | V, C (Cụm) | V, C (Mảng) | V*, C (VP) | V* (đọc) | V*, C, A |
| **P2. Smart Calendar (4 lớp + Cá nhân)** | V, C (cá nhân) | V, C (đơn vị) | V, C (cá nhân) | V (Cụm), C | V (Mảng), C | V*, E (08 phòng) | V* (công khai/họp) | V*, C, E |
| **P3.1. Kế hoạch (06 chặng + BGH)** | — | C, E (sửa) | — | R (Cụm/Ngày TN) | R (Chuyên môn) | R (Thể thức), E (BGH) | V* (BKT: giám sát) | A, S |
| **P3.2. Ticket Đăng tải `/su-kien`** | — | C | — | V (Cụm) | E (Phong trào setup) | V* | V* | A (Publish) |
| **P3.3. Ticket Cấp GCN (SLA 07 ngày)** | E (nhập phụ) | C | — | R (đối chiếu TN) | V (Phong trào) | R, E (soạn QĐ) | V* (BKT) | A, S (QĐ) |
| **P3.4. Ticket Truyền thông và Ấn phẩm** | — | C | E (nộp sản phẩm) | V (Cụm) | E, R, A (Tuyên giáo) | V* | V* | A (Xuất bản) |
| **P3.5. Ticket Đặt 08 Phòng EIU và VP `206.B06`** | — | C | C (mượn TB) | V (Cụm) | C, V | R, E, A, S (Chánh VP `TL.`) | V* (BKT) | A, S |
| **P3.6. Kiện toàn Tổ chức và Thi đua 3 cấp** | — | C, R (Cấp 1) | — | R (Nhân sự/Cấp 2) | R (Cấp 2 SV5T) | E (lưu QĐ) | V* (BKT) | A, S (Cấp 3) |
| **P4. Kanban 04 Cột và Broadcast** | V, E (được giao) | V, C, E (đơn vị) | V, C, E (Tiểu ban) | V, C, E (Broadcast Cụm) | V, C, E (Broadcast Mảng) | V*, C, E (Broadcast) | V* (BKT) | V*, C, E (Broadcast) |
| **P5. Trạm Sự kiện và QR Check-in** | E (quét QR) | C, E (đối soát) | E (hậu cần QR) | V (Cụm) | E (Phong trào) | V* (đối chiếu GCN) | V* | V*, E |
| **P6. Họp Không giấy và Giám sát BKT** | — | V (họp giao ban) | — | V (họp mở rộng) | V (họp mở rộng) | C, E (thư ký/biên bản) | V, E (chất vấn/vote); BKT: Audit + Đơn mật | C, E, A, S (chủ trì) |
| **P7. Văn thư Số 02 Hệ thống và Wiki** | V (Wiki) | V (đơn vị + Wiki) | V (Wiki) | V (Cụm + Wiki) | V (Mảng + Wiki) | V*, C, E, S (cấp số) | V* (BKT: giám sát) | V*, A, S |
| **P8. Đơn vị của tôi (25 CH / 30 CLB / Đội)** | V (đơn vị) | V, C, E, R (Cấp 1) | — | V (các đơn vị trong Cụm) | V (CLB/Đội liên quan) | V* (hành chính) | V* (BKT) | V*, A |

---

## CHƯƠNG 3 — ĐẶC TẢ CHI TIẾT 08 PHÂN HỆ LIÊN THÔNG

---

### PHÂN HỆ 1 — BÀN LÀM VIỆC CÁ NHÂN VÀ THÔNG TIN ĐIỀU HÀNH

#### 1.1. Mục tiêu và Nguyên lý Bố cục Kép
Phân hệ 1 là màn hình đích mặc định khi truy cập `/workspace`. Thiết kế theo **Bố cục Kép 02 Cột Song song (Dual-Column Command Layout)** giúp cán bộ Hội vừa nhìn thấy **việc nào cần quyết ngay hôm nay**, vừa nắm được **lịch trình 7 ngày sắp tới** mà không phải mở nhiều tab, đồng thời tiếp nhận tức thì các **Chỉ đạo Nội bộ** từ Thường trực và tra cứu **Danh bạ Cán bộ toàn trường**.

#### 1.2. Đặc tả Giao diện và Các Khối Thành phần
1. **Thanh Điều khiển Ngữ cảnh trên đỉnh trang:**
   - Tiêu đề phân hệ (`Montserrat Bold UPPERCASE`) + tên vai trò và đơn vị đang hoạt động.
   - Công tắc phạm vi dữ liệu 02 trạng thái: **`Theo vai trò đang chọn`** ↔ **`Gộp tất cả vai trò kiêm nhiệm của tôi`**.
   - **Dải Chỉ số Tải Vận hành (Operational Pulse — tối đa 04 ô ngang, tuyệt đối không phải điểm KPI cá nhân):** (a) `Hồ sơ chờ xử lý`, (b) `Sắp chạm SLA (≤ 48 giờ)`, (c) `Lịch công tác 7 ngày tới`, (d) `Chỉ đạo chưa xác nhận đọc`.
2. **Khối Bảng tin Chỉ đạo Nội bộ (Internal Directives Banner / Feed):**
   - Hiển thị 02 chỉ đạo khẩn/mới nhất ngay dưới thanh chỉ số (bấm `Xem tất cả Chỉ đạo` mở danh sách đầy đủ).
   - Mỗi bản tin có: Mức độ ưu tiên (`Khẩn` `#C10230`, `Quan trọng` `#FCB900`, `Thông tin` `#0054A6`), Đơn vị phát hành (`BTK`, `Văn phòng 206.B06`, `Ban TC-XDH`, `Ban TG-PT`), Trích yếu, Đính kèm văn bản liên kết Phân hệ 7, và nút hành động bắt buộc **`Đã nắm thông tin`** (`min-h-[40px]`).
   - **Bảng Thống kê Xác nhận Đọc (dành cho Người ban hành, VP, Cụm trưởng, BKT, BTK):** Thanh tiến độ `Đã nắm thông tin: 48 / 55 đơn vị (87%)`, tab lọc **`Danh sách Đơn vị và Cán bộ chưa đọc`**, kèm nút **`Gửi nhắc việc nhanh`** (tạo thông báo ưu tiên đẩy lên đầu Bàn làm việc của đơn vị chưa đọc).
3. **Bố cục Kép Chính (`lg:grid-cols-12`, khoảng cách `gap-6`):**
   - **Cột Trái (`lg:col-span-7` hoặc `8/12`) — `Danh sách Việc cần giải quyết của tôi` (Action Inbox):**
     - Gom tự động 06 nguồn tác vụ vào một hàng đợi thống nhất:
       1. Hồ sơ Kế hoạch chờ góp ý / rà soát thể thức / duyệt / chỉnh sửa theo ý kiến BGH (Luồng 3.1).
       2. Ticket chuyên môn chờ tiếp nhận / xử lý / phê duyệt (Luồng 3.2, 3.3, 3.4, 3.5).
       3. Hồ sơ Tổ chức và Thi đua chờ Sơ duyệt Cấp 1 / Thẩm định Cấp 2 / Chốt duyệt Cấp 3 (Luồng 3.6).
       4. Đầu việc Kanban và Đầu việc Broadcast được giao sắp đến hạn (Phân hệ 4).
       5. Phiên biểu quyết hoặc Câu hỏi chất vấn đang chờ phản hồi (Phân hệ 6).
       6. Chỉ đạo nội bộ chưa bấm `Đã nắm thông tin`.
     - **Thứ tự sắp xếp mặc định theo SLA (SLA-First Ranking):** `Quá hạn (Đỏ #C10230)` → `Trong 24 giờ tới (Vàng #FCB900)` → `Trong 72 giờ tới (Xanh #0054A6)` → `Đang chờ xử lý khác (Xám trung tính)`.
     - **Bộ lọc nhanh dạng Pill:** `Tất cả`, `Cần duyệt`, `Sắp quá SLA`, `Trả sửa`, `Đầu việc`.
     - Mỗi dòng hiển thị: Huy hiệu nguồn (`KH`, `GCN`, `PHÒNG`, `MEDIA`, `SV5T`, `TASK`, `HỌP`), Tiêu đề, Đơn vị gửi, Nhãn vai trò cần dùng (khi bật chế độ gộp kiêm nhiệm), Đếm ngược SLA (`Còn 2 ngày làm việc`, `Quá hạn 1 ngày`), và 02 nút 1-chạm (`Xem nhanh` mở Preview Drawer / `Mở chi tiết`).
   - **Cột Phải (`lg:col-span-5` hoặc `4/12`) — `Lịch tuần 7 ngày tới` (7-Day Agenda):**
     - Lấy trực tiếp dữ liệu từ Phân hệ 2 (Smart Calendar), nhóm theo từng ngày từ Hôm nay đến `Hôm nay + 6 ngày`.
     - Mỗi mục lịch có thanh vạch màu trái 3px theo đúng 04 lớp màu (`#0054A6`, `#C10230`, `#A68556`/`#FCB900`, `#51803A`) hoặc nét đứt cho Ghi chú cá nhân; hiển thị khung giờ (`Crimson Text`), tiêu đề, mã phòng (`B11.202`, `206.B06`...) và Audience Tag.
     - Bấm vào mục lịch mở ngay **`Preview Drawer`** để thao tác không cần chuyển trang; góc trên phải có nút `Mở Lịch Toàn màn hình` (chuyển sang Phân hệ 2) và `+ Ghi chú cá nhân`.
4. **Khối Danh bạ Cán bộ Toàn trường (Staff Directory — Nút mở Tab/Ngăn chuyên biệt ngay tại Phân hệ 1):**
   - Tìm kiếm tức thì theo Họ tên, MSSV, Email `@eiu.edu.vn`, Chức vụ, Ban chuyên môn, Cụm Khoa hoặc tên Chi hội / CLB / Đội.
   - Bộ lọc nhanh theo nhóm: `Ban Thư ký (05)`, `Ban Chấp hành (15)`, `Ban Kiểm tra (05)`, `Văn phòng 206.B06`, `Ban TC-XDH và 05 Cụm trưởng`, `Ban TG-PT (02 Mảng)`, `BCH 25 Chi hội`, `BCN 30 CLB và Đội`.
   - Thẻ cán bộ hiển thị: Họ tên, Ảnh/Monogram, toàn bộ các chức vụ kiêm nhiệm, Khoa/Khóa, Email (nút sao chép nhanh), SĐT (nút sao chép nhanh). **Không có nút "Nhắn tin" hay mở phòng chat rời.**

#### 1.3. Cấu trúc Dữ liệu (Field Schema — Chỉ đạo Nội bộ)

| Tên trường | Kiểu dữ liệu | Bắt buộc | Mô tả và Quy tắc |
| :--- | :--- | :---: | :--- |
| `id` | `UUID` | Có | Định danh duy nhất bản tin chỉ đạo. |
| `code` | `VARCHAR(40)` | Có | Mã chỉ đạo nội bộ (VD: `CD-2026-014`). |
| `title` | `VARCHAR(300)` | Có | Tiêu đề ngắn gọn, không dùng `&`. |
| `content_markdown` | `TEXT` | Có | Nội dung chỉ đạo, có thể đính kèm liên kết văn bản Phân hệ 7 (`linked_document_id`). |
| `priority` | `ENUM` | Có | `'URGENT'` \| `'IMPORTANT'` \| `'INFO'`. |
| `issuer_unit_code` | `VARCHAR(50)` | Có | Đơn vị ban hành (`BTK-HSV`, `VP-HSV`, `BAN-TCXDH`, `BAN-TGPT`, `BKT-HSV`). |
| `audience_tags` | `TEXT[]` | Có | Danh sách Audience Tags mục tiêu (khớp hệ tag Phân hệ 2). |
| `require_ack` | `BOOLEAN` | Có | Mặc định `true`: yêu cầu người nhận bấm `Đã nắm thông tin`. |
| `ack_deadline_at` | `TIMESTAMPTZ` | Không | Hạn chót xác nhận đã nắm thông tin. |
| `read_receipts` | Bảng con | — | `(directive_id, user_id, unit_code, position_id, acknowledged_at)` — chỉ ghi 1 lần duy nhất cho mỗi cặp `(directive_id, user_id, unit_code)`. |

#### 1.4. Quy tắc Nghiệp vụ và Trường hợp Biên
- **BR-1.1 (Đồng bộ Xác nhận Đọc theo Đơn vị):** Với các chỉ đạo gửi tới `25 Chi hội` hoặc `30 CLB`, khi bất kỳ thành viên Thường trực nào (Chi hội trưởng/phó hoặc Chủ nhiệm/Phó CN) của đơn vị đó bấm `Đã nắm thông tin`, trạng thái đọc cấp đơn vị được ghi nhận là **Đã nắm** (ghi rõ họ tên người xác nhận và thời điểm), đồng thời vẫn giữ nút xác nhận cá nhân cho các cán bộ còn lại trong BCH/BCN đơn vị.
- **BR-1.2 (Ranh giới Quyền khi Gộp Kiêm nhiệm):** Khi bật `Gộp tất cả vai trò kiêm nhiệm`, hệ thống hiển thị badge vai trò trên mỗi tác vụ trong Action Inbox, nhưng **không tự động thực thi hành động phê duyệt** nếu vai trò hiện tại trên Context Switcher chưa khớp; bấm duyệt sẽ hiển thị hộp thoại xác nhận chuyển ngữ cảnh 1-chạm để đảm bảo Audit Log ghi chính xác thẩm quyền ký duyệt.
- **Edge Case 1.1 (Không có việc tồn đọng):** Hiển thị trạng thái trống tích cực (Empty State học thuật): `"Hiện không có hồ sơ hay đầu việc nào chờ xử lý ở vai trò này"` kèm liên kết nhanh mở Smart Calendar hoặc Tạo Kế hoạch / Ticket mới.

---

### PHÂN HỆ 2 — LỊCH CÔNG TÁC CÁ NHÂN HÓA THEO TAG (SMART CALENDAR)

#### 2.1. Mục tiêu và Cơ chế Phân phối Tự động theo Audience Tags
Smart Calendar là trục thời gian trung tâm của toàn bộ E-Office. Thay vì mỗi Ban hay Cơ sở phải tự ghi lịch rời rạc, mọi sự kiện, cuộc họp, hạn chót đầu việc và lịch đặt 08 phòng EIU đều được gắn **Audience Tags** ngay lúc khởi tạo và tự động phân phối đúng người, đúng vai trò.

#### 2.2. Hệ thống Audience Tags Chuẩn Hóa

| Nhóm Tag | Định danh Tag chuẩn | Đối tượng tự động nhận lịch |
| :--- | :--- | :--- |
| **Cấp Trường và Ban** | `Toàn BCH`, `BTK`, `BKT`, `VP 206.B06`, `Ban TC-XDH`, `Ban TG-PT`, `Mảng Tuyên giáo`, `Mảng Phong trào`, `Đội CTVXK` | Toàn bộ nhân sự có bản ghi `user_positions` đang hoạt động thuộc đơn vị/mảng tương ứng. |
| **08 Tiểu ban** | `TB Design`, `TB Video`, `TB Photo`, `TB Tài chính`, `TB Nội dung – Kịch bản`, `TB MC`, `TB Hậu cần – Sân khấu`, `TB Lễ tân – Khánh tiết` | Thành viên thuộc Tiểu ban chuyên môn tương ứng và lãnh đạo mảng quản lý. |
| **05 Cụm Quản lý** | `Cụm CNTT`, `Cụm QTKD`, `Cụm KT`, `Cụm KHSK`, `Cụm CLB – Đội – Nhóm` | Cụm trưởng (Ban TC-XDH) và Thường trực tất cả Chi hội / CLB thuộc Cụm đó. |
| **55+ Cơ sở Hội** | `Chi hội 21QTKD01` ... `Chi hội 26KHSK01` (25 mã); `CLB-SV5T`, `CLB-BLOOD`, `CLB-VOICEUP`, `CLB-BEAM`... (30 mã) | BCH Chi hội / BCN CLB / BĐH Đội và thành viên nội bộ của cơ sở tương ứng. |
| **Dự án và Cá nhân** | `BTC:<Mã sự kiện>`, `@<user_id>` | Thành viên được phân công vào Ban Tổ chức sự kiện cụ thể hoặc cá nhân được gắn đích danh. |

#### 2.3. 04 Lớp Màu Chuẩn và Ghi chú Cá nhân (Tuyệt đối không có Lớp Lịch trực VP)

| Lớp lịch (`layer_type`) | Mã màu chuẩn (`DESIGN.md`) | Nguồn dữ liệu liên thông tự động | Quyền tạo mới |
| :--- | :--- | :--- | :--- |
| **Lớp 1 — Chương trình và Sự kiện** | **`#0054A6`** (HSV Signature Blue) | Tự sinh khi Kế hoạch đạt `Đã được phê duyệt` (Luồng 3.1) hoặc khi Ticket Đăng sự kiện được publish (Luồng 3.2). | Luồng 3.1 / 3.2, BTK, Ban TG-PT (Phong trào). |
| **Lớp 2 — Hội họp** | **`#C10230`** (EIU Crimson) | Tự sinh từ Phân hệ 6 (Họp BTK hàng tháng, BCH hàng quý, Giao ban cơ sở, Họp BKT, Họp Ban/Cơ sở). | BTK, VP `206.B06`, Trưởng Ban, Trưởng BKT, Thường trực Cơ sở (họp nội bộ đơn vị). |
| **Lớp 3 — Deadline Đầu việc và SLA** | **`#A68556`** (EIU Academic Sand) / **`#FCB900`** (Active Amber khi còn ≤ 24 giờ) | Tự sinh từ hạn hoàn thành Đầu việc Kanban / Broadcast (Phân hệ 4) và hạn SLA 07 ngày làm việc của Ticket GCN (Luồng 3.3). | Tự động từ Phân hệ 3 và Phân hệ 4. |
| **Lớp 4 — Đặt 08 Phòng EIU và Mượn tài sản `206.B06`** | **`#51803A`** (EIU Campus Green) | Tự sinh khi Ticket Đặt 08 Phòng EIU đạt `ROOM_CONFIRMED` hoặc Ticket Mượn thiết bị `206.B06` được duyệt (Luồng 3.5). | Tự động từ Luồng 3.5 (Văn phòng `206.B06` điều phối). |
| **Lớp Riêng tư — Ghi chú và Nhắc lịch Cá nhân** | Viền nét đứt `border-slate-400`, nền `#F5F5F5`, chữ `#133F68` | Tạo trực tiếp trên Smart Calendar hoặc Cột phải Phân hệ 1; `visibility = 'PRIVATE'`, **chỉ duy nhất chính chủ tài khoản thấy** (không hiển thị cho bất kỳ cấp quyền nào khác, kể cả Cấp 6 hay BKT). | Mọi cán bộ (Cấp 2–6). |

> **Xác nhận loại trừ:** Hệ thống **không tồn tại** lớp lịch `Trực Văn phòng 206.B06` (`DUTY_SHIFT`). Riêng phòng `206.B06` xuất hiện ở Lớp 4 khi có lịch họp/làm việc được đặt hợp lệ qua Luồng 3.5.

#### 2.4. Đặc tả Giao diện Toàn màn hình, Công tắc Đa vai trò và Preview Drawer
1. **Thanh công cụ Lịch Toàn màn hình (Calendar Toolbar):**
   - Điều hướng thời gian: `< Hôm nay >`, tiêu đề tháng/tuần/ngày (`Montserrat Bold`).
   - **03 Chế độ hiển thị:** **`Tháng`** (lưới 7 cột, mỗi ô hiện tối đa 3 thanh màu + `+N mục khác`) | **`Tuần`** (trục giờ `06:30 – 21:30` theo giờ hoạt động thực tế tại EIU, thể hiện rõ độ dài khối sự kiện và đặt phòng) | **`Lịch trình ngày`** (danh sách tuần tự chi tiết theo từng khung giờ, tối ưu tuyệt đối trên di động).
   - **Bộ lọc 04 Lớp màu + Ghi chú cá nhân:** 05 checkbox pill có chấm màu để bật/tắt nhanh từng lớp.
   - **Công tắc Đa vai trò (Role Scope Switch):** `Theo vai trò đang chọn` ↔ `Gộp tất cả vai trò kiêm nhiệm của tôi`.
   - **Công tắc Lớp Toàn trường:** Nút bật **`Lịch tổng thể cấp Trường`** — khi bật, phủ thêm các sự kiện cấp Trường và khung giờ đã khóa của 08 phòng EIU (dưới dạng nền mờ `opacity-80` có viền nhãn `Toàn trường`) giúp mọi cơ sở tránh tổ chức chồng lịch; các cuộc họp kín BTK/BKT chỉ hiện khối `"Bận — Lịch công tác BTK/BKT"` mà ẩn tiêu đề và tài liệu với người ngoài thành phần.
   - **Nút Xuất `.ics`:** Xuất tệp `iCalendar (.ics)` chuẩn RFC 5545 theo bộ lọc đang xem (hoặc xuất riêng 1 sự kiện ngay trong Preview Drawer) để nhập vào Google Calendar, Apple Calendar, Outlook.
2. **Ngăn Xem nhanh Tác nghiệp (`Preview Drawer`):**
   - Trượt từ cạnh phải (`440px` trên desktop, full-screen sheet trên mobile) khi bấm vào bất kỳ mục lịch nào.
   - Hiển thị: Nhãn Lớp màu, Tiêu đề, Thời gian (`DD.MM.YYYY • HH:mm – HH:mm` bằng `Crimson Text`), Địa điểm / Mã phòng chuẩn EIU, Danh sách Audience Tags, Đơn vị chủ trì, Tóm tắt nội dung.
   - **Nút Tác nghiệp trực tiếp theo loại mục:**
     - Nếu là Sự kiện (Lớp 1): `Mở Hồ sơ Sự kiện`, `Mở Trạm QR Check-in` (nếu là BTC), `Tải tệp .ics`.
     - Nếu là Hội họp (Lớp 2): `Xác nhận tham dự / Xin vắng có phép`, `Mở Phòng Họp không giấy`, `Điểm danh QR`.
     - Nếu là Deadline Đầu việc (Lớp 3): `Đánh dấu Hoàn thành`, `Mở Thẻ Kanban`.
     - Nếu là Đặt phòng / Tài sản (Lớp 4): `Xem Phiếu xác nhận phòng`, `Mở Ticket Luồng 3.5`.
     - Nếu là Ghi chú cá nhân: `Chỉnh sửa`, `Xóa ghi chú`.

#### 2.5. Cơ chế Cảnh báo Trùng lịch Thông minh (Smart Conflict Detection Engine)
Thuật toán kiểm tra xung đột (`existing.start_at < candidate.end_at AND existing.end_at > candidate.start_at` có tính cả biên độ setup/dọn dẹp đối với phòng) kích hoạt tự động ở **03 thời điểm bắt buộc**:

| Điểm chạm kích hoạt | Điều kiện phát hiện xung đột | Mức độ xử lý và Phản hồi UI |
| :--- | :--- | :--- |
| **1. Trình Kế hoạch sự kiện mới (Luồng 3.1)** | (a) Trùng giờ với sự kiện cấp Trường khác; (b) Trùng giờ với sự kiện khác trong cùng Cụm Khoa; (c) Trùng địa điểm đã khóa trong 08 phòng EIU. | **Cảnh báo Mềm (Soft Warning — Vàng `#FCB900`):** Hiển thị danh sách sự kiện trùng để BTC cân nhắc dời lịch hoặc ghi rõ lý do tổ chức song song. Nếu trùng phòng EIU đã khóa cứng → **Cảnh báo Đỏ (`#C10230`)** gợi ý chọn phòng khác. |
| **2. Tạo Cuộc họp mới (Phân hệ 6)** | Có $\ge 01$ đại biểu triệu tập trùng lịch họp khác hoặc trùng sự kiện mà đại biểu đó là BTC. | **Cảnh báo Mềm kèm danh sách nhân sự bận:** Hiển thị chính xác tên các đồng chí bị trùng lịch (VD: `Đ/c Trần Thị Thu Huyền bận họp Cụm CNTT 14:00–15:30`) + gợi ý khung giờ trống chung gần nhất. |
| **3. Gửi Ticket Đặt 08 Phòng EIU (Luồng 3.5)** | Phòng được chọn đã có bản ghi `ROOM_CONFIRMED` hoặc `PENDING_EXTERNAL_CHECK` giao nhau về khung giờ (bao gồm `setup_buffer_minutes`). | **Chặn cứng (Hard Block — Đỏ `#C10230`)** đối với phòng đã `ROOM_CONFIRMED` (không cho gửi trùng); **Cảnh báo xếp hàng** nếu đang có Ticket chờ duyệt; đồng thời tự động đề xuất các phòng trống khác trong danh mục 08 phòng có sức chứa tương đương. |

#### 2.6. Trường hợp Biên
- **Edge Case 2.1 (Sự kiện nhiều ngày / Chiến dịch):** Mùa hè xanh, Xuân tình nguyện, Lớp bồi dưỡng chính trị kéo dài nhiều ngày hiển thị dạng thanh kéo dài (All-day spanning bar) ở đầu lưới Tuần/Tháng, không che kín khung giờ họp trong ngày.
- **Edge Case 2.2 (Xuất `.ics` không làm lộ thông tin mật):** Tệp `.ics` xuất từ chế độ `Lịch tổng thể cấp Trường` tự động lọc bỏ toàn bộ ghi chú cá nhân của người khác và tiêu đề các cuộc họp kín không thuộc thành phần triệu tập của người xuất.

---

### PHÂN HỆ 3 — TRUNG TÂM XÉT DUYỆT HỒ SƠ VÀ TICKET CHUYÊN MÔN HÓA

#### 3.0. Cơ chế Lõi Dùng chung Toàn bộ Phân hệ 3 (Shared Approval Core)

Mọi hồ sơ và Ticket trong 06 luồng chuyên môn hóa (3.1 đến 3.6) đều kế thừa bắt buộc 05 năng lực lõi sau:
1. **Trả sửa Không hủy Luồng (Non-destructive Revision Loop):** Khi bất kỳ cấp góp ý, rà soát hay phê duyệt nào yêu cầu điều chỉnh, hồ sơ chuyển sang trạng thái `REVISION_REQUIRED` (hoặc `BGH_FEEDBACK_REVISION`), **tuyệt đối không hủy mã hồ sơ** và không bắt tạo lại từ đầu. Người gửi sửa trực tiếp trên hồ sơ cũ và nộp lại đúng luồng.
2. **Quản lý Phiên bản Tài liệu (`v1 -> v2 -> v3`):** Mỗi lần nộp lại tệp đính kèm `.docx` / `.pdf` / `.xlsx` đều tạo một bản ghi bất biến trong `document_versions` kèm số phiên bản tăng dần (`v1`, `v2`, `v3`...), ghi chú các điểm đã chỉnh sửa (`revision_summary`), thời gian và người tải lên. Cấp duyệt luôn xem mặc định bản mới nhất và có thể đối chiếu lại các bản cũ.
3. **Duyệt và Góp ý Song song (Parallel Review Fan-out / Fan-in):** Ở các chặng cần nhiều bên thẩm định đồng thời (ví dụ Cụm trưởng + Ban TG-PT), tất cả người góp ý nhận tác vụ cùng lúc thay vì chờ nối tiếp. Hệ thống hiển thị danh sách trạng thái từng bên (`Đã đồng thuận` / `Có góp ý cần sửa` / `Đang chờ`).
4. **Ký Ủy quyền Chuẩn Thể thức HSV EIU (`TM.`, `KT.`, `TL.`):** Khi phê duyệt và phát hành văn bản, hệ thống tự ánh xạ đúng cấp thẩm quyền theo `eiu-hsv-signatures` và Điều 4 QĐ 24/QĐ-HSV:
   - `TM. BAN CHẤP HÀNH` / `TM. BAN THƯ KÝ` — **Chủ tịch** (`Trương Châu Phước Lộc`).
   - `TM. BAN CHẤP HÀNH` / `KT. CHỦ TỊCH` — **Phó Chủ tịch Thường trực** (`Nguyễn Như Quỳnh`) hoặc **Phó Chủ tịch** (`Trần Thị Thu Huyền` đối với mảng TC-XDH / Kiểm tra).
   - `TL. BAN THƯ KÝ` — **Chánh Văn phòng** (`Nguyễn Mỹ Hạnh`) cho thông báo, giấy giới thiệu, công văn giao dịch, phiếu xác nhận phòng, và người trình mặc định trong Khung 4/5/6 chữ ký Nội bộ EIU.
   - `TL. BAN THƯ KÝ` / `KT. CHÁNH VĂN PHÒNG` — **Phó Chánh Văn phòng** (`Phạm Thị Hồng Ngọc` hoặc `Lê Thị Hải Yến`) khi Chánh Văn phòng ủy quyền/vắng mặt.
   - Mọi hành động ký ủy quyền bắt buộc lưu vết `acting_as_authority` và `delegated_by` trong Audit Log bất biến.
5. **Bình luận Gắn ngữ cảnh có `@tag` (Contextual Comments):** Thay thế hoàn toàn phòng chat rời. Mỗi hồ sơ/Ticket có ngăn thảo luận phải hỗ trợ gõ `@` để gọi tên cán bộ, Ban hoặc Tiểu ban (tự gửi thông báo vào Action Inbox của người được tag), phân loại nhãn `Góp ý nội dung` / `Lỗi thể thức` / `Ý kiến BGH`, và nút đánh dấu **`Đã khắc phục`** cho từng điểm góp ý.

---

#### 3.1. Luồng 3.1 — Trình duyệt Kế hoạch (06 Chặng có Vòng lặp BGH Nhà trường)

##### a) Sơ đồ Máy trạng thái (State Machine — 06 Chặng và Vòng lặp BGH)

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Cơ sở / BTC soạn dự thảo (v1)
    DRAFT --> PARALLEL_CONTENT_REVIEW: Chặng 1 -> Trình KH (v1)<br/>+ Chạy kiểm tra trùng lịch

    state PARALLEL_CONTENT_REVIEW {
        [*] --> ClusterReview: Cụm trưởng (Ban TC-XDH)<br/>+ Ngày TN (nếu có)
        [*] --> DeptReview: Các Ban liên quan<br/>(Ban TG-PT Mảng PT / TG)
    }

    PARALLEL_CONTENT_REVIEW --> REVISION_REQUIRED: Có góp ý cần sửa nội dung
    REVISION_REQUIRED --> PARALLEL_CONTENT_REVIEW: BTC nộp lại (v2, v3...)

    PARALLEL_CONTENT_REVIEW --> OFFICE_FORMAT_CHECK: Chặng 2 đạt -> Chuyển Văn phòng 206.B06

    OFFICE_FORMAT_CHECK --> REVISION_REQUIRED: Lỗi thể thức / Khung chữ ký / Kinh phí
    OFFICE_FORMAT_CHECK --> BTK_REVIEW: Chặng 3 đạt thể thức -> Trình BTK

    BTK_REVIEW --> REVISION_REQUIRED: BTK yêu cầu chỉnh sửa
    BTK_REVIEW --> APPROVED: Kế hoạch nội bộ HSV<br/>(Không cần trình BGH)
    BTK_REVIEW --> SUBMITTED_TO_BGH: Chặng 4 BTK duyệt -> Chặng 5:<br/>Tiếp tục trình BGH nhà trường

    SUBMITTED_TO_BGH --> BGH_FEEDBACK_REVISION: BGH / Chi ủy / KTTC góp ý điều chỉnh
    BGH_FEEDBACK_REVISION --> BTK_REVIEW: BTC sửa nội dung (v2/v3)<br/>-> Trình BTK duyệt lại

    SUBMITTED_TO_BGH --> APPROVED: BGH phê duyệt -> Chặng 6:<br/>BTK chuyển "Đã được phê duyệt"

    APPROVED --> [*]: Tự cấp số Văn thư + Ghi Smart Calendar<br/>+ MỞ KHÓA tạo Ticket vận hành (3.2–3.5)
```

##### b) Đặc tả Chi tiết 06 Chặng

| Chặng | Mã trạng thái (`plan_status`) | Nhãn giao diện tiếng Việt | Chủ thể xử lý | Nghiệp vụ và Điều kiện chuyển tiếp |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `DRAFT` → `SUBMITTED` | `Bản nháp` → `Đã trình Kế hoạch` | Thường trực Cơ sở (Cấp 3) / BTC / Ban Chuyên môn | Nhập thông tin chương trình, chọn Hệ thống văn bản (`eiu-internal` nếu trình BGH/kinh phí hoặc `hsv-external`), tải tệp `.docx` đúng quy tắc tên file `[XX-KH]`, khai báo đề xuất Ngày tình nguyện (hệ thống tự kiểm tra mốc $\ge 72$ giờ theo Điều 4 QĐ 28), chạy **Cảnh báo trùng lịch thông minh**. |
| **2** | `PARALLEL_CONTENT_REVIEW` | `Đang góp ý nội dung (Song song)` | Cụm trưởng phụ trách (Cấp 4B) + Ban liên quan (Cấp 4C); nếu có Ngày TN có thêm Trưởng Ban TC-XDH | Góp ý độc lập, song song. Chuyển Chặng 3 khi tất cả bên được chỉ định bấm `Thống nhất nội dung`. Nếu bất kỳ bên nào bấm `Yêu cầu điều chỉnh` → `REVISION_REQUIRED` (BTC tải `v2`). |
| **3** | `OFFICE_FORMAT_CHECK` | `Văn phòng rà soát thể thức` | Văn phòng `206.B06` (Phó Chánh VP Văn thư `Lê Thị Hải Yến` / Chánh VP `Nguyễn Mỹ Hạnh`) | Kiểm tra Checklist thể thức: định dạng trang A4 (`L=3.0, R=1.5, T=2.0, B=2.0 cm`), 3 dòng Condensed trong `eiu-internal`, khung 4/5/6 chữ ký, bảng kinh phí 6 cột + dòng `Bằng chữ:`, dấu kết thúc `./.`. Đạt → trình Chặng 4; lỗi → trả sửa về BTC. |
| **4** | `BTK_REVIEW` | `Chờ Ban Thư ký phê duyệt` | Thường trực Ban Thư ký (Cấp 6) | Đánh giá chủ trương tổng thể và tính khả thi. Nếu là Kế hoạch cần trình BGH (`requires_bgh_approval = true`) → bấm `Duyệt và Trình BGH nhà trường` (Chặng 5). Nếu thuộc thẩm quyền nội bộ HSV (`requires_bgh_approval = false`) → bấm `Phê duyệt ban hành` (nhảy thẳng Chặng 6). |
| **5** | `SUBMITTED_TO_BGH` | `Tiếp tục trình BGH nhà trường` | Chánh Văn phòng `Nguyễn Mỹ Hạnh` (theo dõi đối ngoại) và Thường trực BTK | Ghi nhận ngày gửi bản trình ký lên Đoàn trường → Chi ủy (`Mai Sơn Tùng`) → Phòng KTTC (`Lê Thị Dung`, nếu có kinh phí) → Hiệu trưởng (`Ngô Minh Đức`) / Chủ tịch HĐT (`Nguyễn Tấn Lợi`).<br>• **Nhánh vòng lặp BGH (`BGH_FEEDBACK_REVISION`):** Khi BGH góp ý chỉnh sửa, VP/BTK ghi nhận chi tiết ý kiến BGH → hồ sơ quay thẳng về **BTC điều chỉnh nội dung (`v2`, `v3`...)** → BTC nộp lại sẽ đi vào **`BTK_REVIEW` (trình BTK duyệt lại)** *(cho phép tùy chọn gọi VP rà nhanh nếu sửa bảng kinh phí)* → BTK duyệt tiếp → quay lại **`Tiếp tục trình BGH nhà trường`**. |
| **6** | `APPROVED` | `Đã được phê duyệt` | Thường trực Ban Thư ký (Cấp 6) xác nhận sau khi có bản phê duyệt của BGH | Tải lên bản PDF đã ký duyệt/đóng dấu (nếu trình BGH). Hệ thống kích hoạt **03 tác vụ liên thông tự động:**<br>1. Tự động cấp số vào Sổ Văn thư (Phân hệ 7: `[XX-KH]` → `[NN-KH]`).<br>2. Ghi tự động lên Smart Calendar (Lớp 1 `#0054A6`).<br>3. **Mở khóa nút tạo chuỗi Ticket vận hành (Luồng 3.2, 3.3, 3.4, 3.5)** và tự gợi ý sinh Checklist đầu việc Kanban (Phân hệ 4). |

##### c) Field Schema (Hồ sơ Kế hoạch — `plan_submissions`)
- `id`, `draft_code` (`[XX-KH]`), `official_doc_number` (`NN/KH-HSV` cấp tại Chặng 6), `document_system` (`'eiu-internal' | 'hsv-external'`), `signature_frame_level` (`4 | 5 | 6 | null`), `title`, `submitting_unit_id`, `event_start_at`, `event_end_at`, `proposed_room_id` (tham chiếu 08 phòng EIU hoặc địa điểm ngoài), `estimated_budget_vnd`, `has_volunteer_days`, `volunteer_category`, `base_volunteer_days`, `is_late_3day_exception`, `requires_bgh_approval`, `current_version` (`1, 2, 3...`), `bgh_round_count` (`0, 1, 2...`), `status`, `parallel_reviewers_json`, `bgh_feedback_history_json`, `approved_pdf_url`, `linked_document_id`, `unlocked_operations_at`.

##### d) Quy tắc Nghiệp vụ và Trường hợp Biên
- **BR-3.1.1 (Khóa Quy tắc 03 ngày QĐ 28):** Nếu `has_volunteer_days = true` và `(event_start_at - submitted_at) < 72 giờ`, biểu mẫu tự động khóa tùy chọn công nhận Ngày tình nguyện và hiển thị căn cứ Điều 4 QĐ 28/QĐ-HSV; chỉ tài khoản **Cấp 6 (Ban Thư ký)** mới thấy cờ `Phê duyệt ngoại lệ nộp trễ` kèm bắt buộc nhập lý do vào Audit Log.
- **BR-3.1.2 (Cổng Mở khóa Ticket):** Các Ticket vận hành Luồng 3.2 (Đăng `/su-kien`) và Luồng 3.3 (Cấp GCN) mặc định yêu cầu chọn `plan_id` có trạng thái `APPROVED` (ngoại lệ duy nhất: BTK Cấp 6 có quyền tạo trực tiếp sự kiện đột xuất cấp Trường).
- **Edge Case 3.1 (Rút Kế hoạch / Hủy Chương trình):** Người gửi hoặc BTK có thể chuyển Kế hoạch sang `CANCELLED` kèm lý do; nếu đã có phòng EIU đặt trước hoặc sự kiện đã ghi trên Smart Calendar, hệ thống tự động giải phóng lịch phòng và gửi thông báo hủy đến toàn bộ Audience Tags.

---

#### 3.2. Luồng 3.2 — Ticket Đăng tải Sự kiện lên `/su-kien`

##### a) Sơ đồ Luồng Trạng thái
```mermaid
flowchart LR
    T1["BTC gửi Ticket<br/>(Kế thừa dữ liệu KH đã duyệt)"] --> T2["Ban TG-PT (Mảng Phong trào)<br/>Tiếp nhận và Setup sự kiện"]
    T2 -- "Thiếu thông tin / Ảnh bìa" --> REV["Trả sửa BTC<br/>(v1 -> v2)"]
    REV --> T2
    T2 -- "Setup hoàn tất" --> T3["Thường trực BTK<br/>Duyệt Publish"]
    T3 -- "Yêu cầu điều chỉnh" --> T2
    T3 -- "Phê duyệt" --> T4["Tự động Publish lên /su-kien<br/>+ Mở Trạm QR Check-in (P5)<br/>+ Đồng bộ Smart Calendar"]
```

##### b) Field Schema và Quy tắc Nghiệp vụ
- **Trường dữ liệu thừa kế từ Kế hoạch (`plan_id`):** Tiêu đề chương trình, Đơn vị tổ chức, Thời gian (`start_time`, `end_time`), Địa điểm và khu vực lọc (`EIU` / `HCM` / `OTHER`), Khung giờ lọc (`MORNING` / `AFTERNOON` / `EVENING` / `MULTI_DAY`), Ngày tình nguyện đã duyệt (`base_volunteer_days`, hệ số `×1/×2/×3`), Tiêu chuẩn SV5T liên kết (`Đạo đức tốt` / `Học tập tốt` / `Thể lực tốt` / `Tình nguyện tốt` / `Hội nhập tốt`).
- **Trường bổ sung do BTC / Ban TG-PT (Phong trào) hoàn thiện:** Mô tả chương trình, Danh sách quyền lợi (`benefits[]`), Chỉ tiêu đăng ký (`max_participants`), Có tính Điểm rèn luyện hay không (`has_training_points` — cố định hiển thị **`+1 ĐRL`** chuẩn `DESIGN.md` mục 5.5), Thời điểm mở/đóng đăng ký, Ảnh bìa 16:9 (`image_url`), Cấu hình điểm danh (`check_in_only` hoặc `check_in_and_out`), Danh sách CTV/BTC được cấp quyền mở Trạm QR Check-in (Phân hệ 5).
- **BR-3.2.1 (Chủ động Setup bởi Mảng Phong trào):** Ban TG-PT Mảng Phong trào (Trưởng mảng `Nguyễn Mai Gia Tường`, Phó mảng `Nguyễn Thị Thùy Nhi`, `Nguyễn Thanh Đạt`) có toàn quyền chuẩn hóa câu chữ, kiểm tra đủ 05 tiêu chí lọc của `/su-kien` trước khi đẩy lên Thường trực bấm nút `Duyệt Publish`.
- **BR-3.2.2 (Khớp 07 Tag Trạng thái `/su-kien`):** Ngay sau khi Publish, sự kiện tự động tính nhãn trạng thái theo thời gian thực (`Chưa mở đăng ký`, `Đang mở đăng ký`, `Còn 5 ngày`, `Còn 2 ngày`, `Đã đóng đăng ký`, `Đang diễn ra`, `Đã kết thúc`) tuân thủ 100% `DESIGN.md`.

---

#### 3.3. Luồng 3.3 — Ticket Đề nghị Cấp Giấy chứng nhận (GCN — Chuẩn QĐ 28/QĐ-HSV)

##### a) Sơ đồ Luồng Trạng thái và Đồng hồ SLA 07 Ngày Làm việc
```mermaid
flowchart LR
    G1["BTC gửi Ticket GCN<br/>(KH đã duyệt + DS cá nhân Phụ lục 1<br/>xếp MSSV tăng dần)"] --> G2["Văn phòng 206.B06 kiểm tra DS<br/>và Soạn dự thảo QĐ cấp GCN<br/>(Đếm SLA 07 ngày làm việc)"]
    G2 -- "Sai MSSV / Thiếu minh chứng / Sai hệ số" --> GREV["Trả sửa BTC<br/>(Tạm dừng SLA;<br/>đặt lại khi nộp DS hợp lệ)"]
    GREV --> G1
    G2 -- "DS hợp lệ + Dự thảo [XX-QĐ-GCN]" --> G3["Thường trực BTK duyệt<br/>và Ký ban hành QĐ<br/>(Không tự ký cho chính mình)"]
    G3 -- "Cần điều chỉnh" --> G2
    G3 -- "Ban hành QĐ" --> G4["Cấp số QĐ vào Văn thư (P7)<br/>+ Đẩy E-Certificate về /portal<br/>+ Cộng Ngày TN vào SV5T<br/>+ Mở tra cứu /tra-cuu-gcn"]
```

##### b) Field Schema và Quy tắc Nghiệp vụ Bắt buộc (QĐ 28/QĐ-HSV)
- **Đầu vào bắt buộc của Ticket GCN:**
  - `plan_id` và `event_id` (liên kết Kế hoạch đã duyệt và Sự kiện trên `/su-kien`).
  - `cert_header_type`: `'HSV_ONLY'` (Hội Sinh viên VN Trường ĐHQTMĐ) hoặc `'DOAN_HSV'` (Đoàn TNCS Hồ Chí Minh – Hội Sinh viên VN Trường ĐHQTMĐ).
  - `recipient_list[]` (lấy 1-chạm từ Phân hệ 5 Trạm QR Check-in hoặc nhập/tải bảng Phụ lục 1): Mỗi dòng gồm `stt`, `full_name`, `student_id` (regex bắt buộc `^\d{10}$`), `email` (`@eiu.edu.vn`), `role_multiplier` (`×1` / `×2` / `×3`), `proposed_volunteer_days` (tự tính `= base_days × multiplier`, riêng Hiến máu cố định `5.0` không nhân hệ số), `evidence_link` (nhật ký check-in QR hoặc đường dẫn minh chứng).
- **BR-3.3.1 (Tự động Sắp xếp Tăng dần theo MSSV — Phụ lục 1 QĐ 28):** Hệ thống **tự động sắp xếp** toàn bộ danh sách theo `student_id` tăng dần trước khi khóa nộp và gán `decision_serial_number` (STT trên Quyết định trùng tuyệt đối với Số thứ tự trên E-Certificate).
- **BR-3.3.2 (Quy tắc Tính SLA 07 Ngày Làm việc — Điều 5 và 6 QĐ 28):**
  - Đồng hồ SLA bắt đầu chạy tại `valid_list_submitted_at` (thời điểm Văn phòng xác nhận danh sách hợp lệ cuối cùng), cộng đúng **07 ngày làm việc** (bỏ qua Thứ Bảy, Chủ nhật và bảng ngày lễ Việt Nam cấu hình trong hệ thống).
  - Cảnh báo tự động lên Action Inbox của Văn phòng và BTK khi còn $\le 02$ ngày làm việc (`#FCB900`) và đỏ khẩn cấp khi quá hạn (`#C10230`).
  - Nếu Văn phòng trả sửa do danh sách thiếu/sai → đồng hồ SLA tạm dừng và **đặt lại 07 ngày làm việc mới** khi BTC nộp lại danh sách hợp lệ.
- **BR-3.3.3 (Chống Xung đột Lợi ích khi Ký Quyết định):** Nếu người ký Quyết định (ví dụ Chủ tịch `Trương Châu Phước Lộc`) có tên trong danh sách nhận GCN của chương trình đó, hệ thống tự động cảnh báo và yêu cầu tách hoặc chuyển thẩm quyền ký thay (`KT. CHỦ TỊCH` — Phó Chủ tịch Thường trực `Nguyễn Như Quỳnh`).
- **BR-3.3.4 (Quy tắc Hiển thị Chữ ký E-Certificate Phụ lục 2):** Mặc định `allow_digital_seal_image = false` — E-Certificate luôn hiển thị cụm **`(Đã ký)`** kèm Họ tên, Chức vụ người ký và **Mã QR trỏ trực tiếp tới Quyết định công nhận** tại `/tra-cuu-gcn`. Tuyệt đối không chèn ảnh con dấu/chữ ký tươi nếu chưa có cờ cho phép đặc biệt của BTK.
- **BR-3.3.5 (Đẩy trực tiếp vào Hồ sơ Hội viên `/portal`):** Ngay khi Quyết định ban hành, từng bản ghi sinh viên lập tức hiển thị trong `/portal?tab=activities` (tab Hoạt động và Giấy chứng nhận) và tự động cộng `approved_volunteer_days` vào tiêu chuẩn `Tình nguyện tốt` tại `/portal?tab=sv5t`.

---

#### 3.4. Luồng 3.4 — Ticket Truyền thông và Đặt Ấn phẩm

##### a) Sơ đồ Luồng Trạng thái
```mermaid
flowchart LR
    M1["BTC / Cơ sở gửi Ticket<br/>(Brief nội dung + Hạn đăng + KH)"] --> M2["Ban TG-PT (Mảng Tuyên giáo)<br/>Tiếp nhận và Phân công"]
    M2 --> M3["03 Tiểu ban (Design / Video / Photo)<br/>và Nhóm Biên tập thực hiện<br/>(Tự sinh Thẻ Kanban P4)"]
    M3 -- "Nộp sản phẩm v1/v2" --> M4["Trưởng mảng Tuyên giáo<br/>(hoặc Phó mảng) Duyệt chuyên môn"]
    M4 -- "Trả sửa nhận diện / chính tả" --> M3
    M4 -- "Đạt chuẩn thương hiệu EIU × HSV" --> M5["Thường trực BTK<br/>Duyệt xuất bản"]
    M5 -- "Yêu cầu điều chỉnh" --> M4
    M5 -- "Phê duyệt" --> M6["Đăng tải /tin-tuc (CMS)<br/>và Chốt lịch Fanpage / Instagram / TikTok"]
```

##### b) Field Schema và Quy tắc Nghiệp vụ
- **Phân loại yêu cầu (`media_request_types[]` — chọn nhiều):** `Thiết kế Poster / Ảnh bìa`, `Thiết kế Standee / Backdrop`, `Thiết kế Thư mời / Khung Avatar`, `Quay và Dựng Video`, `Chụp ảnh Sự kiện`, `Biên tập và Đăng bài /tin-tuc`, `Đăng bài Fanpage / Instagram / TikTok`.
- **Trường dữ liệu chính:** `plan_id` (nếu gắn sự kiện), `brief_markdown` (thông điệp chính, yêu cầu bắt buộc, kích thước ấn phẩm), `target_channels[]`, `desired_publish_at`, `assigned_subteam_codes[]` (`TB-DESIGN`, `TB-VIDEO`, `TB-PHOTO`, `TB-CONTENT`), `deliverable_versions[]` (link file thiết kế/ảnh/video hoặc bản nháp bài viết Markdown), `linked_cms_post_id`.
- **BR-3.4.1 (Phân tách 02 Phó Ban Mảng Tuyên giáo theo Điều 8 QĐ 24):** Ticket thuộc nhóm `Biên tập bài viết` tự định tuyến về Phó Ban phụ trách Nội dung – Biên tập; Ticket thuộc nhóm `Design / Video / Photo` tự định tuyến về Phó Ban phụ trách Kỹ thuật – Thiết kế; cả hai nhánh đều tổng hợp trình Trưởng mảng Tuyên giáo (`Đặng Trí Toàn`) trước khi trình Thường trực BTK duyệt đăng.
- **BR-3.4.2 (Liên thông Kanban Tiểu ban):** Khi Mảng Tuyên giáo bấm `Giao cho Tiểu ban`, hệ thống tự sinh tương ứng 01 hoặc nhiều thẻ đầu việc trên bảng Kanban của Tiểu ban (Phân hệ 4) gắn ngược mã Ticket để Tiểu ban nộp sản phẩm trực tiếp.

---

#### 3.5. Luồng 3.5 — Ticket Đặt 08 Phòng / Không gian EIU và Hành chính Văn phòng `206.B06`

##### a) Danh mục Chuẩn 08 Phòng và Không gian Tổ chức Sự kiện EIU

> **Ghi chú đối chiếu tài liệu gốc:** Đã kiểm tra toàn bộ 19 trang `KNOWLEDGE/Student-handbook-2026-2027-new-2_compressed-1.pdf`. Sổ tay Sinh viên EIU công bố địa chỉ các Văn phòng Khoa/Phòng/Trung tâm (`104.B3`, `109.B3`, `101.B5`, `B4`, `100.B6`, `206.B06`, `301.B10`, `303.B10`, `309.B10`, `311.B10`, `103-104.B11`, `204.B11`) và không liệt kê bảng mã phòng tổ chức sự kiện riêng. Do đó, E-Office chuẩn hóa chính thức **08 phòng và không gian EIU** dựa trên dữ liệu vận hành thực tế tại `src/data/mock-data.ts` kết hợp mã đơn vị quản lý chính thống từ Sổ tay Sinh viên:

| STT | Mã phòng (`room_code`) | Tên Phòng / Không gian Chuẩn EIU | Sức chứa chuẩn | Thiết bị và Hạ tầng sẵn có | Đơn vị Quản lý Phối hợp |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **01** | `B11.202` | **Hội trường Lớn B11.202** | 400 chỗ | Sân khấu lớn, màn hình LED, hệ thống âm thanh hội trường, micro không dây, bục phát biểu, điều hòa trung tâm | Phòng Quản trị Cơ sở và Phòng CTSV (`101.B5`) |
| **02** | `B3.201` | **Hội trường B3.201** | 150 chỗ | Máy chiếu công suất lớn, hệ thống loa – micro hội thảo, bàn chủ tọa, bục thuyết trình | Phòng Quản trị Cơ sở và Văn phòng Khoa QTKD (`104.B3`) |
| **03** | `B3.102` | **Phòng Hội thảo B3.102** | 120 chỗ | Màn chiếu, hệ thống âm thanh workshop, bàn ghế mô-đun linh hoạt cho thảo luận nhóm | Phòng Quản trị Cơ sở và Phòng Đào tạo (`101.B5`) |
| **04** | `204.B11` | **Không gian Sáng tạo FabLab 204.B11** | 60 chỗ | Không gian STEM – chế tác mẫu, màn hình trình chiếu, bàn làm việc dự án, ổ điện sàn | Trung tâm Thí nghiệm và Chế tác EIU FabLab (`204.B11` – `fablab@eiu.edu.vn`) |
| **05** | `B10.301` | **Phòng Lab Công nghệ Cao B10.301** | 50 chỗ | Dàn máy tính cấu hình cao, đường truyền mạng tốc độ cao, máy chiếu kép, âm thanh phòng lab | Văn phòng Khoa CNTT (`301.B10` – `cit@eiu.edu.vn`) và Bộ phận CNTT |
| **06** | `206.B06` | **Văn phòng Hội Sinh viên 206.B06** *(Phòng 206, Tòa nhà B6)* | 20 chỗ | Bàn họp bàn tròn, màn hình trình chiếu họp không giấy, bảng viết, tủ lưu trữ thiết bị và con dấu Mộc | **Văn phòng HSV Trường** (quản lý trực tiếp theo Điều 3 QĐ 24; *chỉ họp, mượn thiết bị và đóng dấu — KHÔNG có lịch trực*) |
| **07** | `SANH-B6` | **Sảnh Tòa nhà B6** | Không gian mở (≈ 300 lượt) | Không gian sảnh rộng ngoài trời có mái che, khu bố trí bàn hiến máu / gian hàng / backdrop, điểm cấp điện lưu động | Phòng Quản trị Cơ sở và Bộ phận An ninh – Cơ sở vật chất |
| **08** | `SPORT-EIU` | **Khu Liên hợp Thể thao EIU** | Sân bãi (≈ 500 người) | Sân bóng đá, sân bóng rổ, bóng chuyền, khu kiểm tra thể lực Sinh viên Khỏe, hệ thống chiếu sáng buổi tối | Phòng Quản trị Cơ sở và Khoa Giáo dục Đại cương (`309.B10`) |

##### b) Sơ đồ Luồng Ticket Đặt 08 Phòng / Không gian EIU
```mermaid
flowchart LR
    R1["Cơ sở / BTC gửi Ticket đặt phòng<br/>(Chọn 1 trong 08 phòng, khung giờ,<br/>KH đã duyệt / mục đích)"] --> R2{"Kiểm tra xung đột tự động<br/>trên Lịch 08 Phòng"}
    R2 -- "Trùng phòng đã khóa cứng" --> BLOCK["Chặn gửi + Gợi ý khung giờ<br/>hoặc phòng trống tương đương"]
    R2 -- "Không xung đột" --> R3["Văn phòng 206.B06 tiếp nhận<br/>và Điều phối đối ngoại<br/>(Phòng Quản trị / CTSV / Đơn vị quản lý)"]
    R3 -- "Nhà trường không duyệt / Cần đổi giờ" --> RREV["Trả điều chỉnh cho BTC"]
    RREV --> R1
    R3 -- "Xác nhận đối ngoại OK<br/>(206.B06 tự xác nhận)" --> R4["Chánh VP (TL. BTK)<br/>hoặc Thường trực duyệt chốt"]
    R4 --> R5["Tự động KHÓA LỊCH PHÒNG<br/>trên Smart Calendar (#51803A)<br/>+ Phát hành Phiếu Xác nhận Sử dụng Phòng"]
```

##### c) Chi tiết 04 Nhóm Ticket Hành chính tại Văn phòng `206.B06` (Không có Lịch trực)

| Nhóm Ticket (`office_ticket_type`) | Thông tin đầu vào bắt buộc | Luồng duyệt | Kết quả đầu ra tự động |
| :--- | :--- | :--- | :--- |
| **1. Đặt 08 Phòng / Không gian EIU (`ROOM_BOOKING`)** | `room_code` (1 trong 08 mã), `start_at`, `end_at`, `setup_start_at`, `cleanup_end_at`, `expected_attendees`, `plan_id` (bắt buộc với 07 phòng ngoài `206.B06`), `equipment_notes`, `responsible_person_id`. | Auto Conflict Check → VP `206.B06` điều phối đối ngoại (ghi `external_ref_note`) → Chánh VP (`TL. BTK` – `Nguyễn Mỹ Hạnh`) hoặc Thường trực duyệt chốt. | Khóa cứng khung giờ trên Smart Calendar (Lớp 4 `#51803A`) + sinh **Phiếu Xác nhận Sử dụng Phòng** (có mã tra cứu và biên bản bàn giao nguyên trạng sau sự kiện). |
| **2. Mượn và Trả Thiết bị `206.B06` (`ASSET_BORROW`)** | Chọn từ kho `OFFICE_206_ASSETS` (VD: `TS-206-BD01` Bộ đàm Motorola, `TS-206-LOA02` Loa kéo, `TS-206-STD05` Standee và Khung QR, `TS-206-CO01` Cờ và Áo BCH), số lượng mượn, `borrow_from`, `return_due_at`, `plan_id` / mục đích. | Hệ thống kiểm tra tồn kho khả dụng theo khoảng thời gian → Phó Chánh VP Quản trị (`Phạm Thị Hồng Ngọc`) / Cán bộ VP (`Đào Văn Thanh`) duyệt → Ký nhận bàn giao và Ký xác nhận trả. | Trừ `available_qty`, ghi hạn trả vào Smart Calendar (Lớp 4 `#51803A`), nhắc hạn trả trước 24 giờ; ghi biên bản nếu hư hỏng/thiếu. |
| **3. Xin Đóng dấu Mộc Pháp lý HSV (`SEAL_REQUEST`)** | Chọn văn bản đã có chữ ký duyệt hoặc số hiệu từ Phân hệ 7 (`linked_document_id`), số bản đóng dấu (`copy_count`), mục đích/nơi gửi, thời điểm đến đóng dấu tại `206.B06`. | Kiểm tra văn bản đã có thẩm quyền ký hợp lệ chưa → Phó Chánh VP / Chánh VP duyệt và xác nhận đã đóng dấu. | Ghi tự động 01 bản ghi bất biến vào **Sổ Quản lý Con dấu Mộc** (Điều 3 QĐ 24) và Audit Log Ban Kiểm tra. |
| **4. Xin Giấy giới thiệu và Công văn Đối ngoại (`INTRO_OFFICIAL_LETTER`)** | Loại (`GIAY_GIOI_THIEU` / `CONG_VAN_DOI_NGOAI`), Đơn vị tiếp nhận, Nội dung làm việc, Danh sách người được giới thiệu (Họ tên, MSSV, Chức vụ), Hệ thống văn bản (`hsv-external` hoặc `eiu-internal`), Dự thảo đính kèm. | Văn phòng rà soát thể thức → Chánh VP ký thừa lệnh (`TL. BTK`, Điều 4.1c QĐ 24) đối với Giấy giới thiệu/Công văn giao dịch, hoặc trình Chủ tịch ký đối với Công văn quan trọng. | Cấp số tự động vào Sổ Văn thư (Phân hệ 7) và trả tệp `.docx`/`.pdf` hoàn chỉnh. |

##### d) Trường hợp Biên Luồng 3.5
- **Edge Case 3.5.1 (Vượt sức chứa phòng):** Nếu `expected_attendees > room.max_capacity` (ví dụ nhập 300 người nhưng chọn `Phòng Hội thảo B3.102` tối đa 150 chỗ), hệ thống báo cảnh báo đỏ ngay trên biểu mẫu và gợi ý chuyển sang `Hội trường Lớn B11.202` hoặc `Sảnh Tòa nhà B6`.
- **Edge Case 3.5.2 (Hủy đặt phòng và Chống giữ chỗ ảo):** Nếu sự kiện bị hủy hoặc quá 48 giờ trước giờ tổ chức mà BTC chưa xác nhận sử dụng, Văn phòng có nút `Thu hồi lịch phòng` (bắt buộc nhập lý do) để mở lại khung giờ trên Smart Calendar cho đơn vị khác.
- **Edge Case 3.5.3 (Trả thiết bị trễ hạn):** Quá `return_due_at` chưa xác nhận trả sẽ tự đẩy cảnh báo đỏ vào Action Inbox của người mượn, Thường trực đơn vị mượn và Văn phòng `206.B06`.

---

#### 3.6. Luồng 3.6 — Hồ sơ Tổ chức và Xét chọn Thi đua (Đồng bộ `/portal?tab=applications`)

Luồng 3.6 chia thành 02 phân luồng rõ ràng:

##### a) Phân luồng 3.6A — Kiện toàn Nhân sự Cơ sở và Kết nạp Hội viên (Điều 10–11 QĐ 24)
- **Các loại hồ sơ:** (1) `Kiện toàn BCH Chi hội` (chuẩn 05 đ/c: 01 Chi hội trưởng, 02 Chi hội phó, 02 UV BCH), (2) `Kiện toàn BCN CLB / BĐH Đội` (chuẩn 05 đ/c), (3) `Đề nghị Kết nạp Hội viên mới` (kèm danh sách MSSV xếp tăng dần), (4) `Đề nghị Thành lập / Sáp nhập / Giải thể CLB – Đội – Nhóm`.
- **Luồng duyệt:** Cơ sở nộp hồ sơ kèm Biên bản hiệp thương / Nghị quyết cơ sở → **Cụm trưởng phụ trách và Trưởng Ban TC-XDH (`Trần Thị Thu Huyền`) thẩm định nhân sự và điều kiện Điều lệ** → **Ban Thư ký phê chuẩn và ban hành Quyết định công nhận** → **Tự động cập nhật bảng `user_positions`** (mở quyền Cấp 3 / Cấp 2 cho cán bộ mới và hạ quyền cán bộ thôi nhiệm vụ mà không cần IT can thiệp thủ công).

##### b) Phân luồng 3.6B — Xét chọn Thi đua 03 Cấp (Đồng bộ Hai chiều với `/portal`)
- **Phạm vi đồng bộ trực tiếp với `/portal?tab=sv5t` và `/portal?tab=applications`:**
  1. **Danh hiệu "Sinh viên 5 tốt" cấp Trường và "Sinh viên 5 tốt Tiêu biểu Toàn trường"** (chuẩn QĐ 09/QĐ-HSV sửa đổi 2026 và QĐ 41/QĐ-HSV):
     - Tự động tính `effective_gpa = MAX(calculated_year_gpa, cumulative_gpa) >= 3.00`, tự động cộng ngày tình nguyện đã xác thực từ QĐ 28 (`>= 5.0 ngày`), kiểm tra đủ 05 tiêu chuẩn và tiêu chí phụ.
     - Tự động lọc và xếp hạng ứng viên **SV5T Tiêu biểu Toàn trường** (đạt SV5T + $\ge 02$ tiêu chí phụ ở 04 tiêu chuẩn Đạo đức, Học tập, Thể lực, Hội nhập + đạt tiêu chí ưu tiên Tình nguyện; lấy từ cao xuống thấp, trần tối đa **10%** tổng số SV5T cấp trường, tối thiểu 01 sinh viên nếu tổng $< 10$).
  2. **Danh hiệu "Tập thể Sinh viên 5 tốt"** (cho 25 Chi hội và 30 CLB/Đội): Tự động tính 03 chỉ tiêu (100% đăng ký phấn đấu, $\ge 30\%$ đạt SV5T cấp trường, 0% vi phạm kỷ luật).
  3. **Giải thưởng "Sao Tháng Giêng" và Học bổng Đồng hành Sinh viên Vượt khó – Học tốt EIU:** Tiếp nhận hồ sơ sinh viên nộp từ `/portal?tab=applications`.
- **Sơ đồ Xét duyệt 03 Cấp (Trả sửa Không hủy Hồ sơ):**
  - `SUBMITTED` → **Cấp 1 (Cơ sở Hội sơ duyệt tại Phân hệ 8):** BCH Chi hội / BCN CLB kiểm tra minh chứng, nhận xét từng mục → `LEVEL1_APPROVED` hoặc `LEVEL1_RETURNED` (đẩy ngược thông báo kèm lý do về `/portal` cho sinh viên bổ sung).
  - `LEVEL1_APPROVED` → **Cấp 2 (Ban Chuyên môn thẩm định):** Ban TG-PT (Mảng Phong trào và SV5T) phối hợp Ban TC-XDH thẩm định từng minh chứng độc lập → `LEVEL2_APPROVED` hoặc `LEVEL2_RETURNED`.
  - `LEVEL2_APPROVED` → **Cấp 3 (Thường trực BTK / Hội đồng chốt duyệt):** Phê duyệt danh sách chính thức, gắn cờ `SV5T Tiêu biểu (Top 10%)`, xuất danh sách Quyết định tuyên dương chuẩn Phụ lục và cập nhật trạng thái công nhận tức thì lên `/portal?tab=applications` và `/portal?tab=sv5t`.

---

### PHÂN HỆ 4 — QUẢN LÝ ĐẦU VIỆC (KANBAN 04 CỘT VÀ GIAO VIỆC ĐỒNG LOẠT)

#### 4.1. Mục tiêu và Không gian Làm việc Phân vùng
Phân hệ 4 giúp các Ban Chuyên môn, 08 Tiểu ban, Đội CTV Xung kích, Ban Tổ chức sự kiện và 55+ Cơ sở Hội quản trị đầu việc rõ người chịu trách nhiệm, rõ hạn hoàn thành mà **không dùng điểm KPI cá nhân**.

- **Bộ chọn Không gian Bảng (Board Scope Switcher):**
  1. `Bảng Cấp Trường và Các Ban`: Văn phòng `206.B06`, Ban TC-XDH (và 05 Cụm), Ban TG-PT (Mảng Tuyên giáo / Mảng Phong trào).
  2. `Bảng 08 Tiểu ban và Đội CTVXK`: Tiểu ban Design, Video, Photo, Tài chính, Nội dung – Kịch bản, MC, Hậu cần – Sân khấu, Lễ tân – Khánh tiết – Văn thể mỹ.
  3. `Bảng BTC theo Sự kiện`: Mỗi Kế hoạch đã duyệt (Luồng 3.1) tự có 01 bảng Kanban vận hành riêng.
  4. `Bảng Nội bộ Cơ sở Hội`: Không gian riêng của từng Chi hội (`25 Chi hội`) và CLB/Đội (`30 CLB`).

#### 4.2. Đặc tả Bảng Kanban 04 Cột Chuẩn

| Cột | Mã trạng thái (`task_status`) | Quy tắc chuyển trạng thái |
| :---: | :--- | :--- |
| **1** | `TODO` (`Chưa làm`) | Đầu việc mới tạo, mới tự sinh từ KH/Biên bản họp/Ticket, hoặc mới nhận qua Broadcast. |
| **2** | `IN_PROGRESS` (`Đang thực hiện`) | Người phụ trách kéo sang khi bắt đầu triển khai; cho phép đánh dấu hoàn thành từng mục Checklist con và tải tệp sản phẩm nháp. |
| **3** | `IN_REVIEW` (`Chờ kiểm tra`) | Bắt buộc điền/đính kèm sản phẩm bàn giao (`deliverable_url` hoặc ghi chú kết quả); hệ thống tự đẩy 01 mục vào Action Inbox của Người giao việc / Trưởng mảng kiểm tra. |
| **4** | `DONE` (`Hoàn thành`) | Người kiểm tra bấm `Xác nhận hoàn thành` (hoặc chính người thực hiện chốt nếu `require_review = false`). Tự động gạch ngang deadline trên Smart Calendar (Lớp 3). |

#### 4.3. Giao việc Đồng loạt (Broadcast Tasking cho 25 Chi hội và 30 CLB)
Tính năng đặc thù giải quyết bài toán triển khai chỉ đạo diện rộng của HSV EIU:
- **Người có quyền Broadcast:** Cấp 6 (BTK), Cấp 4D (VP `206.B06`), Cấp 4B (Ban TC-XDH và 05 Cụm trưởng trong phạm vi Cụm), Cấp 4C (Ban TG-PT trong mảng phụ trách).
- **Bộ chọn Đích Thông minh (Target Selector):**
  - Chọn nhanh 1-chạm: `Toàn bộ 25 Chi hội`, `Toàn bộ 30 CLB và Đội`, `Tất cả 55 Cơ sở Hội`.
  - Lọc theo nhóm: `04 Cụm Khoa (CIT / BBS / SET / SNS)`, `06 Cụm Thi đua Khóa (21–26)`, `04 Khối CLB (Học thuật / Nghệ thuật / Thể thao / Cộng đồng)`.
- **Cơ chế vận hành:** Tạo 01 bản ghi cha `task_broadcasts` và tự động sinh `N` thẻ đầu việc con `tasks` gắn trực tiếp vào Bảng Nội bộ và Action Inbox của từng đơn vị đích.
- **Ma trận Tiến độ Hoàn thành (Broadcast Progress Matrix):** Hiển thị bảng lưới trực quan theo từng Cụm/Khối (VD: `Đã hoàn thành: 19/25 Chi hội`, `Đang làm: 4`, `Quá hạn: 2`), cho phép xem tệp nộp của từng Chi hội/CLB ngay trên 1 dòng và bấm **`Gửi nhắc việc tới các đơn vị chưa hoàn thành`**.

#### 4.4. Tự động Sinh Đầu việc từ 03 Nguồn Nghiệp vụ

| Nguồn kích hoạt | Hành vi tự động |
| :--- | :--- |
| **1. Kế hoạch đạt `APPROVED` (Luồng 3.1)** | Hiển thị hộp chọn `Khởi tạo Bộ Đầu việc Vận hành BTC` gồm mẫu 06 thẻ chuẩn: (1) Gửi Ticket Đăng tải `/su-kien`, (2) Gửi Ticket Đặt phòng EIU, (3) Gửi Ticket Truyền thông và Ấn phẩm, (4) Gửi Ticket Mượn thiết bị `206.B06`, (5) Chuẩn bị Trạm QR Check-in, (6) Gửi Ticket Đề nghị Cấp GCN (hạn sau sự kiện 02 ngày). |
| **2. Ticket Truyền thông (Luồng 3.4)** | Khi Ban TG-PT (Tuyên giáo) phân công Tiểu ban, tự sinh thẻ trên bảng `TB Design / Video / Photo` gắn ngược `ticket_id`. |
| **3. Biên bản Họp Không giấy (Phân hệ 6)** | Trong phần Kết luận cuộc họp, mỗi gạch đầu dòng giao nhiệm vụ có nút `Tạo Đầu việc` — tự điền nội dung, người chịu trách nhiệm, hạn hoàn thành và đường dẫn ngược về Biên bản họp. |

#### 4.5. Field Schema và Quy tắc
- **Trường của `tasks`:** `id`, `board_scope_type`, `board_scope_id`, `broadcast_id` (null nếu việc đơn), `source_type` (`'MANUAL' | 'PLAN' | 'TICKET' | 'MEETING' | 'BROADCAST'`), `source_id`, `title`, `description_markdown`, `status` (`TODO | IN_PROGRESS | IN_REVIEW | DONE`), `priority` (`URGENT | HIGH | NORMAL`), `assignee_ids[]`, `reviewer_id`, `unit_code`, `due_at`, `require_review`, `checklist_items_json`, `deliverable_urls[]`, `created_by`.
- **Ràng buộc bắt buộc:** Không tính điểm thưởng/phạt cá nhân; chỉ dùng Bình luận `@tag` ngay bên trong thẻ đầu việc để trao đổi chỉnh sửa.

---

### PHÂN HỆ 5 — TRẠM VẬN HÀNH SỰ KIỆN VÀ QR CHECK-IN ĐỘNG

#### 5.1. Mục tiêu và Điểm kích hoạt
Phân hệ 5 là trạm hiện trường phục vụ Ban Tổ chức sự kiện, Thường trực Cơ sở (Cấp 3), Đội CTV Xung kích và CTV hỗ trợ (Cấp 2) vận hành điểm danh chính xác, chống điểm danh hộ và chuyển dữ liệu sạch không lỗi định dạng sang Luồng 3.3 (Ticket Đề nghị Cấp GCN). Trạm tự động mở khóa khi Ticket Đăng tải Sự kiện (Luồng 3.2) được duyệt Publish lên `/su-kien`.

#### 5.2. Đặc tả Chế độ Vận hành Trạm QR Check-in Động
1. **Chế độ Kiosk / Màn hình Hội trường (Dynamic Rotating QR):**
   - Hiển thị toàn màn hình trên máy chiếu/màn hình LED tại Hội trường `B11.202`, `B3.201`, `B3.102` hoặc Sảnh `B6`.
   - Sinh mã QR động đổi token tự động mỗi **45 giây** (sử dụng HMAC-SHA256 TOTP kết hợp `events.qr_secret_seed` và khung thời gian hiện tại, cho phép trễ tối đa 01 chu kỳ mạng). Sinh viên mở tài khoản `@eiu.edu.vn` quét trực tiếp — **vô hiệu hóa hoàn toàn hành vi chụp ảnh màn hình gửi qua Zalo điểm danh hộ**.
2. **Chế độ CTV Quét Thẻ Hội viên (Scanner Mode — Mobile First):**
   - Cán bộ/CTV mở camera trực tiếp trên trình duyệt điện thoại, quét **Mã QR Hội viên** trên `/portal` của sinh viên tại bàn đón tiếp.
   - Phản hồi xúc giác và thị giác tức thì trong $< 300\text{ms}$: Xanh `#51803A` (Check-in thành công + hiển thị Họ tên, MSSV, Chi hội), Vàng `#FCB900` (Đã check-in trước đó — tránh ghi trùng), Đỏ `#C10230` (Mã không hợp lệ hoặc không thuộc tên miền `@eiu.edu.vn`).
3. **Cấu hình Phiên Điểm danh 01 Chiều / 02 Chiều:**
   - Hỗ trợ `Check-in đầu giờ` hoặc `Check-in đầu giờ + Check-out cuối giờ` (chỉ chuyển `attendance_status = 'completed'` khi đủ cả hai lượt đối với hội thảo/tập huấn yêu cầu dự trọn buổi).
4. **Hàng đợi Ngoại tuyến (Offline Check-in Buffer):**
   - Tại các không gian ngoài trời sóng yếu (`Khu Liên hợp Thể thao EIU`, `Sảnh B6`, địa bàn chiến dịch ngoại tỉnh), chế độ CTV quét thẻ tự động lưu đệm bản ghi vào `IndexedDB` kèm dấu thời gian thiết bị và tự đồng bộ khi có lại kết nối mạng.

#### 5.3. Màn hình Đối soát Điểm danh và Xuất Danh sách Sạch sang Ticket GCN
- **Bộ đếm Thời gian thực:** `Đã đăng ký` • `Đã Check-in` • `Hoàn thành đủ điều kiện` • `Walk-in (đăng ký bổ sung tại chỗ)` • `Vắng mặt`.
- **Gán Hệ số Vai trò Đoàn – Hội (Phụ lục 2 QĐ 09/QĐ-HSV):**
  - Với các chương trình thuộc nhóm `06 - Công tác Đoàn – Hội` (`is_union_work_multiplier_eligible = true`), BTC chọn vai trò từng thành viên ngay trên bảng đối soát:
    - `Trưởng / Phó Ban, Đội, Đội hình BTC` → **Hệ số 3 (`×3`)**.
    - `Thành viên Ban Tổ chức` → **Hệ số 2 (`×2`)**.
    - `CTV hỗ trợ / Chiến sĩ / Sinh viên tham gia` → **Hệ số 1 (`×1`)**.
  - Với Hiến máu tình nguyện (`04 - Sức khỏe`) → hệ thống khóa cố định **`5.0 ngày/lần`**, không nhân hệ số.
- **Nút 1-chạm `Xuất Danh sách Sạch sang Ticket Cấp GCN (Luồng 3.3)`:**
  - Tự động chạy **05 bước làm sạch dữ liệu (Pre-GCN Sanitizer):**
    1. Lọc đúng các bản ghi `attendance_status = 'completed'` (hoặc được BTC xác nhận hợp lệ kèm ghi chú lý do đối với trường hợp ngoại lệ có minh chứng ảnh).
    2. Loại bỏ bản ghi trùng lặp theo `student_id`.
    3. Kiểm định định dạng `student_id` (đúng 10 chữ số `^\d{10}$`) và email `@eiu.edu.vn`; đánh dấu đỏ các dòng lỗi để BTC sửa trước khi đẩy.
    4. **Tự động sắp xếp tăng dần theo MSSV 10 chữ số** đúng chuẩn Phụ lục 1 QĐ 28/QĐ-HSV.
    5. Tự đính kèm Nhật ký điểm danh (Check-in Log Snapshot) làm minh chứng điện tử hợp lệ và khởi tạo ngay bản nháp Ticket Luồng 3.3 (cũng hỗ trợ tải file `.xlsx` / `.csv` dự phòng).

#### 5.4. Trường hợp Biên
- **Edge Case 5.1 (Sinh viên Walk-in chưa đăng ký trước trên `/su-kien`):** BTC quét Mã QR Hội viên của sinh viên tại bàn đón tiếp; nếu còn sức chứa hoặc BTC bật cờ `Cho phép bổ sung Walk-in`, hệ thống tự tạo bản ghi `event_registrations` đánh dấu `is_walkin = true` và check-in ngay.
- **Edge Case 5.2 (Sự kiện nhiều buổi / Chiến dịch dài ngày):** Cho phép cấu hình tối đa `N` phiên điểm danh con (`session_1..session_n`) và ngưỡng hoàn thành tối thiểu (VD: tham dự ít nhất $4/5$ buổi học lớp bồi dưỡng cảm tình Đoàn – Hội mới đạt điều kiện cấp GCN).

---

### PHÂN HỆ 6 — HỘI HỌP KHÔNG GIẤY VÀ GIÁM SÁT BAN KIỂM TRA

#### 6.1. Không gian Hội họp Không giấy (Paperless Meeting — Chuẩn QĐ 23/QĐ-HSV)

##### a) Phân loại Cuộc họp Đa cấp theo Điều 8 QĐ 23/QĐ-HSV

| Mã loại họp (`meeting_type`) | Tên loại cuộc họp | Chu kỳ theo QĐ 23 | Thành phần mặc định (Audience Tags) | Mức bảo mật tài liệu |
| :--- | :--- | :--- | :--- | :--- |
| `BTK_MONTHLY` | Họp Ban Thư ký định kỳ / bất thường | Hàng tháng | `BTK`, `Chánh VP` (thư ký) | Mật nội bộ BTK |
| `BCH_QUARTERLY` | Họp Ban Chấp hành định kỳ / bất thường | Hàng quý | `Toàn BCH`, `BKT` (mời dự), `VP 206.B06` | Nội bộ BCH và BKT |
| `UNIT_BRIEFING` | Hội nghị Giao ban Cơ sở Hội | Hàng quý | `Toàn BCH`, `BKT`, `25 Chi hội`, `30 CLB`, `Đội CTVXK` | Nội bộ toàn hệ thống |
| `BKT_SESSION` | Họp Ban Kiểm tra | Hàng quý / Đột xuất | `BKT` (05 đồng chí) | Mật tuyệt đối BKT |
| `DEPT_UNIT_MEETING` | Họp Ban Chuyên môn / Cụm / Cơ sở Hội | Theo nhu cầu | Ban / Cụm / Chi hội / CLB tương ứng | Nội bộ đơn vị tổ chức |

##### b) Máy trạng thái và 04 Bước Điều hành Phiên họp

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED: Triệu tập họp + Đính kèm tài liệu<br/>+ Kiểm tra trùng lịch + Ghi Smart Calendar (#C10230)
    SCHEDULED --> CHECKIN_OPEN: Mở điểm danh QR + Kiểm tra Túc số (>= 2/3)
    CHECKIN_OPEN --> ONGOING: Chủ tọa khai mạc phiên họp<br/>(Thảo luận + Chất vấn Điều 3.5 + Biểu quyết)
    ONGOING --> MINUTES_DRAFTING: Kết thúc phiên họp -> Thư ký tổng hợp Biên bản (/BB-HSV)
    MINUTES_DRAFTING --> CONCLUDED: Chủ trì và Thư ký duyệt Biên bản<br/>+ Tách Kết luận thành Đầu việc (P4)<br/>+ Lưu Sổ Văn thư (P7)
    CONCLUDED --> [*]
```

1. **Triệu tập và Tài liệu Tập trung:**
   - Gắn Audience Tags triệu tập → tự chạy kiểm tra trùng lịch (Phân hệ 2) và tự đẩy lên Smart Calendar Lớp 2 (`#C10230`).
   - Toàn bộ báo cáo, tờ trình, dự thảo nghị quyết đính kèm tại tab `Tài liệu họp` để đại biểu đọc trước trên laptop/tablet (xóa hoàn toàn in giấy lãng phí).
2. **Điểm danh QR và Xác nhận Túc số (Quorum):**
   - Đại biểu bấm `Xác nhận tham dự` hoặc `Xin vắng có phép` (bắt buộc nhập lý do trước giờ họp để Chủ tọa duyệt) trước phiên họp; tại phiên họp quét QR điểm danh (hỗ trợ cả họp trực tiếp tại `206.B06` / `B3.102` và họp trực tuyến).
   - Thanh tiến độ hiển thị trực tiếp tỷ lệ túc số: `Có mặt: 13/15 UV BCH (86.7% — Đạt túc số >= 2/3)` • `Vắng có phép: 2` • `Vắng không phép: 0`. Dữ liệu chuyên cần tự động đồng bộ về Bảng Giám sát Ban Kiểm tra.
3. **Cổng Chất vấn Chính thức (Chuẩn Điều 3 Khoản 5, QĐ 23/QĐ-HSV):**
   - Quy định pháp lý gốc: Ủy viên BCH có quyền chất vấn và được trả lời về hoạt động của Ban Thư ký, Ban Chấp hành, Ban Kiểm tra và các Ủy viên BCH khác; đồng thời có trách nhiệm trả lời chất vấn các vấn đề liên quan đến trách nhiệm của mình.
   - **Cấu trúc bản ghi Chất vấn (`meeting_interpellations`):** Người chất vấn (UV BCH), Đối tượng được chất vấn (`BTK` / `BCH` / `BKT` / Cá nhân UV BCH cụ thể), Nội dung câu hỏi chất vấn, Tài liệu viện dẫn, Hạn giải trình, Nội dung trả lời giải trình chính thức, Trạng thái (`OPEN` → `ANSWERED` → `CLOSED_IN_MINUTES`). Toàn bộ nội dung chất vấn và giải trình được tự động trích xuất đưa vào Biên bản kỳ họp.
4. **Biểu quyết Nghị quyết (Công khai và Bỏ phiếu kín):**
   - **Chế độ 1 — Biểu quyết Công khai (`PUBLIC_VOTE`):** Áp dụng cho Nghị quyết chương trình công tác, kế hoạch hoạt động. Các lựa chọn: `Tán thành` / `Không tán thành` / `Ý kiến khác (kèm ghi chú)`. Sau khi chốt phiên biểu quyết, hiển thị công khai danh sách lựa chọn của từng đại biểu và tỷ lệ phần trăm.
   - **Chế độ 2 — Bỏ phiếu Kín (`SECRET_BALLOT`):** Áp dụng cho hiệp thương kiện toàn nhân sự, cho rút tên, xem xét kỷ luật Ủy viên BCH / cơ sở Hội theo Điều 1 Khoản 5–6 QĐ 23/QĐ-HSV.
     - **Kiến trúc Bảo mật Hai Bảng (Cryptographic / Schema Separation):**
       - Bảng `meeting_ballot_receipts` **chỉ ghi** `(vote_id, user_id, voted_at)` để chống bỏ phiếu 2 lần và đếm tổng số phiếu phát ra/thu vào.
       - Bảng `meeting_anonymous_ballots` **chỉ ghi** `(id, vote_id, selected_option, submitted_bucket_at)` — **tuyệt đối không lưu `user_id`**, ghi theo thứ tự ngẫu nhiên hóa (shuffle batch) khi chốt thùng phiếu để không ai (kể cả Admin CSDL hay Cấp 6) có thể suy ngược ai bỏ phiếu cho phương án nào.
5. **Biên bản Họp Chuẩn `/BB–HSV` và Tách thành Đầu việc:**
   - Tự tổng hợp danh sách có mặt/vắng mặt, nội dung chất vấn, kết quả biểu quyết và kết luận chỉ đạo thành mẫu Biên bản chuẩn `/BB–HSV` (khung 2 chữ ký cân xứng: Trái `THƯ KÝ – Nguyễn Như Quỳnh`, Phải `CHỦ TRÌ – Trương Châu Phước Lộc`).
   - Mỗi dòng kết luận có nút **`Chuyển thành Đầu việc Kanban`** đẩy thẳng vào Phân hệ 4 kèm người phụ trách và hạn hoàn thành.

#### 6.2. Bảng Giám sát Độc lập của Ban Kiểm tra (BKT Dashboard — Điều 12 QĐ 23)

Chỉ hiển thị cho **05 đồng chí Ban Kiểm tra** (`is_bkt_member = true`: Trưởng BKT `Trần Thị Thu Huyền`, Phó Trưởng BKT `Đặng Trí Toàn`, 03 UV BKT `Nguyễn Thị Thùy Nhi`, `Trần Nguyễn Quỳnh Trân`, `Lê Thị Hải Yến`) và báo cáo tổng hợp định kỳ hàng quý gửi BCH/BTK theo Điều 9 QĐ 23:

1. **Tab 1 — Giám sát Chuyên cần và Kỷ luật Quy chế:**
   - Ma trận tham dự các kỳ họp định kỳ của 15 UV BCH và 55 Cơ sở Hội (Có mặt / Vắng có phép / Vắng không phép; đánh dấu cảnh báo nếu vắng không phép $\ge 02$ kỳ liên tiếp theo Điều lệ Hội).
   - Tỷ lệ chấp hành chế độ thông tin, báo cáo định kỳ và xác nhận `"Đã nắm thông tin"` trên các Chỉ đạo nội bộ của từng Ban, Cụm và Cơ sở Hội.
2. **Tab 2 — Theo dõi Thực hiện Nghị quyết và SLA Toàn hệ thống:**
   - Danh sách Nghị quyết Đại hội II và Nghị quyết kỳ họp BCH/BTK gắn với tiến độ thực tế của các Kế hoạch và Đầu việc liên kết.
   - Bảng cảnh báo vi phạm quy chế vận hành (hồ sơ GCN chạm/quá SLA 07 ngày QĐ 28, kế hoạch xin ngoại lệ 03 ngày, tài sản `206.B06` quá hạn trả chưa bàn giao).
3. **Tab 3 — Nhật ký Hệ thống Bất biến (Immutable Audit Log):**
   - Bảng dữ liệu chỉ đọc (`APPEND-ONLY`, chặn `UPDATE` và `DELETE` ngay ở tầng Trigger/RLS PostgreSQL đối với mọi vai trò kể cả Cấp 6).
   - Ghi vết chi tiết mọi sự kiện trọng yếu: `actor_id`, `acting_position_id`, `acting_tier`, `action_type`, `entity_type`, `entity_id`, `before_snapshot`, `after_snapshot`, `authority_delegation` (`TM.`/`KT.`/`TL.`), `ip_hash`, `created_at`.
   - Bộ lọc nhanh theo Cán bộ, Loại thao tác (Ký duyệt, Trả sửa, Mở ngoại lệ QĐ 28, Đóng dấu Mộc, Thay đổi phân quyền), Khoảng thời gian; hỗ trợ xuất báo cáo kiểm tra quý dạng `.pdf`/`.xlsx`.
4. **Tab 4 — Xử lý Đơn thư, Khiếu nại và Hộp thư Bảo mật:**
   - Tự động tiếp nhận các phản ánh nhóm `GOP_Y_CAN_BO` và `KHIEU_NAI` chuyển tuyến từ Hộp thư Lắng nghe Sinh viên (`/portal`) cũng như đơn khiếu nại/tố cáo nội bộ giữa cán bộ Hội.
   - **Quy tắc Bảo mật Danh tính Tuyệt đối:** Dữ liệu người gửi được mã hóa/ẩn hoàn toàn khỏi Ban TG-PT, Văn phòng và mọi cá nhân liên quan bị phản ánh (nếu một thành viên BKT là đối tượng bị phản ánh, hệ thống tự động kích hoạt quy tắc **`Recusal` — loại quyền truy cập của chính thành viên đó trên hồ sơ này**).
   - Luồng xử lý: `NEW` → `ASSIGNED_TO_BKT_MEMBER` → `VERIFYING` → `CONCLUDED_REPORTED_TO_BCH` → `ARCHIVED`, kèm phản hồi chính thức ẩn danh ngược về người gửi trên `/portal`.

---

### PHÂN HỆ 7 — VĂN THƯ SỐ 02 HỆ THỐNG, KHO HỒ SƠ SỰ KIỆN VÀ WIKI TRI THỨC

#### 7.1. Quản trị Văn thư Số Phân biệt 02 Hệ thống Chuẩn HSV EIU

Hệ thống Văn thư Số quản lý đồng bộ **Văn bản Đi**, **Văn bản Đến** và **Tự động cấp số văn bản** theo đúng 02 hệ thống hành chính thực tế của Hội Sinh viên Trường EIU:

| Tiêu chí so sánh | Hệ thống 1: Đối ngoại và Hệ thống Hội (`hsv-external`) | Hệ thống 2: Nội bộ Trường Đại học Quốc tế Miền Đông (`eiu-internal`) |
| :--- | :--- | :--- |
| **Phạm vi sử dụng** | Gửi HSV TP. Hồ Chí Minh, cơ sở Hội bạn, Đoàn Trường, 25 Chi hội, 30 CLB/Đội; ban hành Quy chế, Quyết định, Quyết định cấp GCN, Biên bản họp, Báo cáo hệ thống Hội. | Trình ký BGH, Hội đồng trường, Chi ủy; phối hợp Phòng KTTC, Phòng CTSV, Phòng Quản trị, Phòng Truyền thông, Khoa/Trung tâm; Kế hoạch có kinh phí, Tờ trình, Giấy đề nghị thanh toán (`ĐNTT`). |
| **Quốc hiệu và Tiêu đề** | Góc trái: `HỘI SINH VIÊN VIỆT NAM TP. HỒ CHÍ MINH` / `BCH HỘI SINH VIÊN VIỆT NAM TRƯỜNG ĐẠI HỌC QUỐC TẾ MIỀN ĐÔNG` + `***`. **Không dùng Quốc hiệu** ở góc phải. | Góc trái: `TRƯỜNG ĐẠI HỌC QUỐC TẾ MIỀN ĐÔNG` / `BCH HỘI SINH VIÊN TRƯỜNG`; Góc phải: `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM` / `Độc lập – Tự do – Hạnh phúc`. Chỉ co giãn `Condensed -0.5pt` cho đúng 03 dòng chuẩn. |
| **Khung chữ ký** | 04 cấp phân quyền chuẩn (`TM.`, `KT.`, `TL.`) hoặc 02 cột cân xứng (`THƯ KÝ` – `CHỦ TRÌ`) cho Biên bản. | Khung **4 chữ ký** (đến Hiệu trưởng `Ngô Minh Đức`), **5 chữ ký** (thêm Chủ tịch HĐT `Nguyễn Tấn Lợi`), **6 chữ ký** (thêm Phòng KTTC `Lê Thị Dung`, mặc định cho KH có kinh phí và `ĐNTT`). Người trình mặc định: `TL. BTK HSV Trường / Chánh Văn phòng — Nguyễn Mỹ Hạnh`. |
| **Ký hiệu mã văn bản** | `QĐ-HSV`, `QĐ-GCN`, `KH-HSV`, `TB-HSV`, `CV-HSV`, `BC-HSV`, `BB-HSV`, `HD-HSV`, `CTr-HSV`. | `KH`, `TTr`, `CV`, `TB`, `ĐNTT`, `PL` (Phụ lục). |

#### 7.2. Bộ máy Bắt buộc Quy tắc Đặt tên File (`Filename Enforcement Engine`)
Mọi tệp văn bản `.docx` hoặc `.pdf` khi tải lên bản chính thức, cấp số ban hành hoặc xuất từ hệ thống **bắt buộc** tuân theo mẫu duy nhất:

```text
YY.MM.DD [HSV] [{Số}-{Viết tắt}] {Trích yếu nội dung}.docx
```

- **Quy tắc sinh tự động và kiểm định (`Validator Regex`):**
  - `YY.MM.DD`: 02 chữ số năm, 02 chữ số tháng, 02 chữ số ngày tạo/ban hành (VD: `26.11.06`).
  - `{Số}`: Khi đang là dự thảo chưa cấp số mang giá trị `XX` (`[XX-KH]`, `[XX-TTr]`, `[XX-QĐ-GCN]`). Ngay khi BTK/Văn phòng duyệt ban hành, hệ thống tự động cấp số tuần tự không trùng trong năm học (2 chữ số `01`, `02`... `99`) và tự đổi tên tệp thành `[01-KH]`, `[36-QĐ-GCN]`.
  - `{Viết tắt}` thuộc tập hợp đóng: `KH`, `TTr`, `CV`, `QĐ`, `QĐ-GCN`, `BB`, `BC`, `TB`, `HD`, `CTr`; riêng chứng từ không có dòng số dùng `[ĐNTT]` hoặc `[PL]`.
  - **Ví dụ hợp lệ chuẩn:**
    - `26.11.06 [HSV] [01-KH] Tổ chức chương trình Ngày hội Hiến máu tình nguyện Trường Đại học Quốc tế Miền Đông năm 2026.docx`
    - `26.11.20 [HSV] [36-QĐ-GCN] Công nhận ngày tình nguyện và cấp giấy chứng nhận Ngày hội Sinh viên Khỏe 2026.pdf`
    - `26.11.25 [HSV] [ĐNTT] Kinh phí tổ chức chương trình Diễn đàn Nghiên cứu Khoa học EIU 2026.docx`
- **Tích hợp Kiểm tra Thể thức (Format Pre-flight Checklist):** Khi cán bộ/BTC tải bản dự thảo lên Luồng 3.1 hoặc Phân hệ 7, hệ thống tự kiểm tra tên file và hiển thị checklist bắt buộc (khổ A4 `L=3.0, R=1.5, T=2.0, B=2.0 cm`, Times New Roman `13pt`, dấu `./.` chỉ ở cuối văn bản chính, phụ lục và dòng `Bằng chữ:` chỉ dùng dấu `.`, dòng trắng sau bảng và trước cụm chữ ký).
- **Đồng bộ Cổng Công khai `/van-ban` và `/tra-cuu-gcn`:** Khi văn bản được gắn cờ `is_public = true` và đạt trạng thái `PUBLISHED`, văn bản tự xuất hiện trên `/van-ban`; riêng các `QĐ-GCN` tự sinh `qr_verification_slug` phục vụ tra cứu chống giả mạo tại `/tra-cuu-gcn`.

#### 7.3. Kho Hồ sơ Sự kiện Trọn gói (Event Dossier Vault)
Mỗi Kế hoạch sự kiện sau khi duyệt (Luồng 3.1) tự động khởi tạo một **Thư mục Hồ sơ Sự kiện khép kín (`event_dossier`)** gom liên kết trực tiếp 08 nhóm chứng từ theo tiến trình sự kiện (không phải sao chép tệp thủ công):
1. `01_KeHoach`: Dự thảo các phiên bản `v1..vn`, lịch sử góp ý song song, ghi nhận vòng lặp BGH và Bản Kế hoạch đã duyệt đóng dấu.
2. `02_PhongVaHauCan`: Ticket đặt 08 Phòng EIU + Phiếu Xác nhận Sử dụng Phòng + Ticket Mượn/Trả thiết bị `206.B06`.
3. `03_TruyenThong`: Ticket Truyền thông (Luồng 3.4), bộ ấn phẩm thiết kế chốt duyệt, link bài đăng `/tin-tuc` và Fanpage.
4. `04_SuKienVaDiemDanh`: Hồ sơ sự kiện `/su-kien`, Nhật ký Check-in/Check-out QR (Phân hệ 5), danh sách Walk-in.
5. `05_GiayChungNhan`: Danh sách Phụ lục 1 (MSSV tăng dần), Ticket GCN, Quyết định cấp GCN (`QĐ-GCN`) và tổng số E-Certificate đã đẩy về `/portal`.
6. `06_TaiChinhThanhToan`: Dự trù kinh phí, Giấy đề nghị tạm ứng / thanh toán (`[ĐNTT]`), Phụ lục chuyển khoản giải thưởng, hóa đơn chứng từ đối soát Phòng KTTC.
7. `07_BaoCaoTongKet`: Báo cáo đánh giá sau sự kiện, hình ảnh tư liệu lưu trữ.
8. **Nút `Xuất Gói Hồ sơ Lưu trữ (.zip)`:** Đóng gói toàn bộ tệp đúng tên chuẩn phục vụ thanh kiểm tra tài chính, thi đua cấp Thành phố hoặc lưu trữ nhiệm kỳ.

#### 7.4. Wiki Biểu mẫu và Sổ tay Chuyển giao Nhiệm kỳ (Handover Hub)
- **Kho Biểu mẫu Chuẩn Hóa (Template Library):** Cung cấp trực tiếp các mẫu `.docx` chuẩn hóa sẵn lề, font, bảng ẩn Quốc hiệu và Khung chữ ký 4/5/6 cho cả 02 hệ thống (`hsv-external` và `eiu-internal`), kèm hướng dẫn điền từng mục.
- **Thư viện Quy chế Pháp lý Nội bộ:** Tra cứu nhanh QĐ 23, QĐ 24, TB 04, QĐ 28, QĐ 09/41 (kèm bảng quy đổi ngày tình nguyện và định mức Thể lực Sinh viên Khỏe).
- **Module Chuyển giao Nhiệm kỳ (Term Handover Checklist — Khóa II → Khóa III):** Danh mục kiểm tra bàn giao theo từng vị trí (Chủ tịch, PCT, Văn phòng `206.B06`, Trưởng Ban TC-XDH, Trưởng 02 Mảng Ban TG-PT, 05 Cụm trưởng, 25 Chi hội trưởng, 30 Chủ nhiệm CLB):
  - Tài sản `206.B06` và Sổ Mộc đang quản lý.
  - Tài khoản quản trị kênh truyền thông, tài liệu thiết kế gốc.
  - Các hồ sơ/Ticket còn mở và các sự kiện/quyết định đang trong kỳ SLA.
  - Biên bản bàn giao điện tử có xác nhận giữa **Người bàn giao**, **Người tiếp nhận** và **Đại diện Ban Kiểm tra / Ban Thư ký chứng kiến**.

---

### PHÂN HỆ 8 — KHÔNG GIAN QUẢN TRỊ CƠ SỞ (`ĐƠN VỊ CỦA TÔI`)

#### 8.1. Đối tượng và Cơ chế Tự động Hiển thị
Phân hệ 8 là "trụ sở số" dành riêng cho **25 Chi hội** (thuộc 04 Cụm Khoa `CIT`, `BBS`, `SET`, `SNS`), **30 Câu lạc bộ** (04 khối Học thuật, Nghệ thuật, Thể thao, Cộng đồng) và **Đội Cộng tác viên Xung kích (`Đội CTVXK`)**.
- Khi cán bộ chuyển Context Switcher sang vai trò **Cấp 3 (Thường trực Cơ sở)**, Phân hệ 8 (`Đơn vị của tôi — [Tên Chi hội / CLB / Đội]`) tự động nổi bật ở đầu thanh điều hướng.
- Khi Cụm trưởng (Cấp 4B), Ban TG-PT (Cấp 4C), BKT (Cấp 5) hoặc BTK (Cấp 6) truy cập Phân hệ 8, hệ thống hiển thị **Danh bạ 55+ Đơn vị Cơ sở theo Cụm/Khối** để chọn vào xem sâu tình hình từng đơn vị ở chế độ giám sát/hỗ trợ.

#### 8.2. 04 Tab Nghiệp vụ Gọn Sắc trong `Đơn vị của tôi`

| Tab | Tên nhãn giao diện tiếng Việt | Chức năng cốt lõi và Luồng liên thông |
| :---: | :--- | :--- |
| **1** | **Hội viên và Tuyển quân** | • Quản lý danh sách Hội viên / Thành viên chính thức và CTV của đơn vị (tự động đồng bộ Họ tên, MSSV, Email, Khoa, Khóa từ `profiles`).<br>• Hiển thị cơ cấu Thường trực hiện hành (chuẩn **05 đ/c BCH Chi hội** hoặc **05 đ/c BCN CLB / BĐH Đội**).<br>• Bật/tắt đợt **Tuyển thành viên / CTV** đồng bộ trực tiếp lên Micro-site công khai `/to-chuc/[slug]`; duyệt/từ chối đơn đăng ký ứng tuyển.<br>• Nút 1-chạm khởi tạo **Hồ sơ Kết nạp Hội viên mới** hoặc **Hồ sơ Kiện toàn Nhân sự** đẩy thẳng vào Luồng 3.6A (Ban TC-XDH thẩm định). |
| **2** | **Tập thể Sinh viên 5 tốt** | • Bảng điều khiển trực quan theo dõi 03 điều kiện cứng của QĐ 09/QĐ-HSV (và QĐ 41/QĐ-HSV):<br>  1. Tỷ lệ sinh viên đăng ký phấn đấu SV5T (thanh tiến độ so với ngưỡng **100%**).<br>  2. Tỷ lệ sinh viên đạt chuẩn SV5T cấp Trường (thanh tiến độ so với ngưỡng **$\ge 30\%$**).<br>  3. Trạng thái kỷ luật (cờ **0% vi phạm**).<br>• Bảng phân tích chi tiết từng hội viên trong đơn vị: đã đạt bao nhiêu/05 tiêu chuẩn, còn thiếu tiêu chuẩn nào (VD: thiếu 1.5 ngày tình nguyện hoặc chưa đạt Thể lực tốt) để BCH Chi hội / BCN CLB vận động tham gia đúng sự kiện đang mở trên `/su-kien`. |
| **3** | **Bàn Ticket và Kế hoạch** | • Một màn hình duy nhất tổng hợp toàn bộ hoạt động hành chính của đơn vị:<br>  - Các **Kế hoạch** đã gửi và trạng thái 06 chặng / vòng lặp BGH (Luồng 3.1).<br>  - Các **Ticket** đang chạy: Đăng sự kiện `/su-kien` (3.2), Cấp GCN và SLA 07 ngày (3.3), Truyền thông và Ấn phẩm (3.4), Đặt 08 Phòng EIU và Mượn thiết bị `206.B06` (3.5).<br>  - Các **Đầu việc Broadcast** do Cấp Trường / Cụm trưởng giao xuống đơn vị (Phân hệ 4).<br>• Thanh nút tạo nhanh: `+ Trình Kế hoạch`, `+ Đặt phòng EIU`, `+ Đặt ấn phẩm`, `+ Mượn thiết bị 206.B06`, `+ Đề nghị cấp GCN`. |
| **4** | **Hàng đợi Sơ duyệt Cấp 1** | • Tiếp nhận tự động toàn bộ hồ sơ hội viên thuộc đơn vị nộp từ `/portal?tab=sv5t` và `/portal?tab=applications` (Danh hiệu Sinh viên 5 tốt, Sao Tháng Giêng, Học bổng Đồng hành).<br>• Giao diện rà soát 02 khung: Cột trái danh sách ứng viên theo trạng thái (`Chờ sơ duyệt` / `Đã trả bổ sung` / `Đã chuyển Cấp 2`); Cột phải chi tiết 05 tiêu chuẩn, bảng tính GPA gia quyền tự động, ngày tình nguyện đã xác thực QĐ 28 và tệp minh chứng.<br>• Thao tác 02 nút dứt khoát: **`Đạt Sơ duyệt — Chuyển Cấp 2`** (đẩy sang Ban TG-PT / Ban TC-XDH) hoặc **`Trả Hội viên Bổ sung`** (bắt buộc nhập lý do từng tiêu chí thiếu, đẩy thông báo ngay về `/portal` không hủy hồ sơ). |

#### 8.3. Trường hợp Biên Phân hệ 8
- **Edge Case 8.1 (Hội viên sinh hoạt đồng thời tại 01 Chi hội gốc và nhiều CLB):** Hồ sơ xét chọn "Sinh viên 5 tốt" cá nhân và chỉ tiêu "Tập thể SV5T" của Chi hội được gắn theo `primary_branch_id` (Chi hội gốc) để tránh tính trùng khi tổng hợp toàn trường; riêng CLB Học thuật/Thể thao/Cộng đồng có nút **`Xác nhận sinh hoạt thường xuyên tại CLB`** (có chữ ký Chủ nhiệm CLB và tên Giảng viên Mentor trong `units.mentor_name`) làm minh chứng tiêu chí phụ cho hội viên trên `/portal?tab=sv5t`.
- **Edge Case 8.2 (Cơ sở có Chi hội trưởng kiêm nhiệm Cấp Trường):** Đảm bảo cơ sở luôn có tối thiểu 02 tài khoản Cấp 3 hoạt động (Chi hội trưởng và 02 Chi hội phó) để không bị tắc nghẽn sơ duyệt Cấp 1 khi Chi hội trưởng bận công tác cấp Trường.

---

## CHƯƠNG 4 — KIẾN TRÚC CƠ SỞ DỮ LIỆU, STATE SCHEMA VÀ SƠ ĐỒ ĐỊNH TUYẾN

### 4.1. Chiến lược Mở rộng từ `docs/03_DATABASE_SCHEMA.md` và Bãi bỏ Trường Cũ

E-Office 2.0 kế thừa toàn bộ các bảng nền tảng đã chuẩn hóa trong `docs/03_DATABASE_SCHEMA.md` (`units`, `profiles`, `user_positions`, `categories`, `posts`, `events`, `event_registrations`, `quizzes`, `quiz_attempts`, `sv5t_academic_years`, `sv5t_applications`, `sv5t_evidences`, `official_documents`, `office_assets`, `meetings`, `student_feedbacks`) và áp dụng **03 thay đổi kiến trúc bắt buộc**:

1. **Bãi bỏ hoàn toàn nghiệp vụ Trực Văn phòng (`DUTY_SHIFT`):**
   - Trong `office_requests` (nếu tồn tại từ phiên bản 1), loại bỏ vĩnh viễn giá trị `'DUTY_SHIFT'` và hợp nhất toàn bộ yêu cầu hành chính Văn phòng `206.B06` vào bảng `service_tickets` với các loại hợp lệ: `ROOM_BOOKING`, `ASSET_BORROW`, `SEAL_REQUEST`, `INTRO_OFFICIAL_LETTER`.
2. **Mở rộng `user_positions` cho Phân quyền 08 Bậc:**
   - Bổ sung cột `eoffice_tier` (`eoffice_tier_enum`), `tgpt_wing` (`'TUYEN_GIAO' | 'PHONG_TRAO' | null`), `cluster_managed` (`faculty_code_enum | 'CLUB' | null`), và `is_bkt_member` (`BOOLEAN`) để RLS và Context Switcher phân tách rạch ròi 08 phân bậc tác nghiệp.
3. **Mở rộng `official_documents` cho 02 Hệ thống Văn bản và Quy tắc Tên File:**
   - Bổ sung cột `document_system` (`'hsv-external' | 'eiu-internal'`), `doc_code_abbr` (`KH`, `TTr`, `CV`, `QĐ`, `QĐ-GCN`, `BB`, `BC`, `TB`, `HD`, `CTr`, `ĐNTT`, `PL`), `signature_frame_level` (`4 | 5 | 6 | null`), `authority_prefix` (`TM.` / `KT.` / `TL.`), `standard_filename` (khớp regex `^\d{2}\.\d{2}\.\d{2} \[HSV\] \[(\d{2}|XX)-(KH|TTr|CV|QĐ|QĐ-GCN|BB|BC|TB|HD|CTr)|ĐNTT|PL\] .+\.(docx|pdf)$`).

### 4.2. Lược đồ SQL DDL Mở rộng (PostgreSQL 15+ / Supabase)

```sql
-- Bật extension btree_gist phục vụ ràng buộc chống trùng khung giờ trên 08 phòng EIU
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================================
-- 1. ENUM TYPES BỔ SUNG CHO E-OFFICE 2.0
-- ============================================================================

CREATE TYPE eoffice_tier_enum AS ENUM (
  'TIER_2_COLLABORATOR',   -- Cấp 2: CTV các Ban / VP, UV BCH cơ sở
  'TIER_3_GRASSROOTS_EXEC',-- Cấp 3: Thường trực Cơ sở (25 Chi hội, 30 CLB, Đội)
  'TIER_4A_SUBTEAM',       -- Cấp 4A: 08 Tiểu ban chuyên môn
  'TIER_4B_TCXDH_CLUSTER', -- Cấp 4B: Ban TC-XDH và 05 Cụm trưởng
  'TIER_4C_TGPT_WINGS',    -- Cấp 4C: Ban TG-PT (02 Mảng Tuyên giáo / Phong trào)
  'TIER_4D_OFFICE_206',    -- Cấp 4D: Văn phòng 206.B06 (Chánh VP, Tổng TK, Phó Chánh VP, CB VP)
  'TIER_5_BCH_BKT',        -- Cấp 5: Ủy viên BCH và Ban Kiểm tra (05 đ/c có cờ is_bkt_member)
  'TIER_6_STANDING_BTK'    -- Cấp 6: Thường trực Ban Thư ký (05 đ/c)
);

CREATE TYPE calendar_layer_enum AS ENUM (
  'EVENT',                 -- Lớp 1: #0054A6 — Chương trình và Sự kiện
  'MEETING',               -- Lớp 2: #C10230 — Hội họp
  'TASK_SLA_DEADLINE',     -- Lớp 3: #A68556 / #FCB900 — Deadline Đầu việc và SLA
  'ROOM_AND_ASSET'         -- Lớp 4: #51803A — Lịch đặt 08 Phòng EIU và Mượn tài sản 206.B06
  -- TUYỆT ĐỐI KHÔNG TỒN TẠI 'DUTY_SHIFT'
);

CREATE TYPE plan_workflow_status_enum AS ENUM (
  'DRAFT',
  'PARALLEL_CONTENT_REVIEW', -- Chặng 2: Cụm trưởng và Ban liên quan góp ý song song
  'REVISION_REQUIRED',       -- Trả sửa nội bộ (không hủy luồng, tăng v1 -> v2)
  'OFFICE_FORMAT_CHECK',     -- Chặng 3: Văn phòng 206.B06 rà soát thể thức
  'BTK_REVIEW',              -- Chặng 4: Ban Thư ký phê duyệt
  'SUBMITTED_TO_BGH',        -- Chặng 5: Tiếp tục trình BGH nhà trường
  'BGH_FEEDBACK_REVISION',   -- Vòng lặp BGH góp ý -> quay BTC sửa -> trình BTK duyệt lại
  'APPROVED',                -- Chặng 6: Đã được phê duyệt (cấp số + mở khóa Ticket)
  'CANCELLED'
);

CREATE TYPE ticket_type_enum AS ENUM (
  'EVENT_PUBLISH',           -- Luồng 3.2: Đăng tải sự kiện lên /su-kien
  'GCN_ISSUANCE',            -- Luồng 3.3: Đề nghị cấp Giấy chứng nhận (SLA 07 ngày)
  'MEDIA_DESIGN',            -- Luồng 3.4: Truyền thông và Đặt Ấn phẩm
  'ROOM_BOOKING',            -- Luồng 3.5: Đặt 08 Phòng / Không gian EIU
  'ASSET_BORROW',            -- Luồng 3.5: Mượn và Trả Thiết bị 206.B06
  'SEAL_REQUEST',            -- Luồng 3.5: Xin đóng dấu Mộc pháp lý HSV
  'INTRO_OFFICIAL_LETTER'    -- Luồng 3.5: Xin Giấy giới thiệu / Công văn đối ngoại
);

CREATE TYPE ticket_status_enum AS ENUM (
  'SUBMITTED',
  'IN_REVIEW',
  'IN_PRODUCTION',           -- Tiểu ban Design/Video/Photo đang sản xuất (Luồng 3.4)
  'PENDING_EXTERNAL_CHECK',  -- VP 206.B06 đang điều phối đối ngoại với Phòng Quản trị / CTSV (Luồng 3.5)
  'REVISION_REQUIRED',       -- Trả sửa không hủy Ticket
  'PENDING_STANDING_APPROVAL',
  'APPROVED_COMPLETED',
  'REJECTED',
  'CANCELLED'
);

CREATE TYPE task_status_enum AS ENUM (
  'TODO',
  'IN_PROGRESS',
  'IN_REVIEW',
  'DONE'
);

-- ============================================================================
-- 2. PHÂN HỆ 1 — BẢNG TIN CHỈ ĐẠO NỘI BỘ VÀ XÁC NHẬN ĐỌC
-- ============================================================================

CREATE TABLE public.internal_directives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) UNIQUE NOT NULL,
  title VARCHAR(300) NOT NULL,
  content_markdown TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL CHECK (priority IN ('URGENT', 'IMPORTANT', 'INFO')),
  issuer_unit_id UUID NOT NULL REFERENCES public.units(id),
  linked_document_id UUID REFERENCES public.official_documents(id) ON DELETE SET NULL,
  audience_tags TEXT[] NOT NULL DEFAULT '{}',
  require_ack BOOLEAN NOT NULL DEFAULT true,
  ack_deadline_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.directive_read_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  directive_id UUID NOT NULL REFERENCES public.internal_directives(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  unit_code VARCHAR(50) NOT NULL,
  position_id UUID REFERENCES public.user_positions(id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(directive_id, user_id, unit_code)
);

-- ============================================================================
-- 3. PHÂN HỆ 2 — SMART CALENDAR (04 LỚP + GHI CHÚ RIÊNG TƯ)
-- ============================================================================

CREATE TABLE public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  layer_type calendar_layer_enum NOT NULL,
  title VARCHAR(400) NOT NULL,
  description TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  is_all_day BOOLEAN DEFAULT false,
  room_code VARCHAR(30),                     -- Tham chiếu 08 phòng EIU nếu tổ chức tại trường
  location_text VARCHAR(300),
  audience_tags TEXT[] NOT NULL DEFAULT '{}',
  is_school_wide_visible BOOLEAN DEFAULT false, -- Hiện khi bật lớp "Lịch tổng thể cấp Trường"
  is_confidential_title BOOLEAN DEFAULT false,  -- Ẩn tiêu đề với người ngoài thành phần (họp kín BTK/BKT)
  source_entity_type VARCHAR(40),            -- 'PLAN', 'EVENT', 'MEETING', 'TASK', 'ROOM_BOOKING', 'ASSET_BORROW'
  source_entity_id UUID,
  organizer_unit_id UUID REFERENCES public.units(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_at >= start_at)
);

CREATE INDEX idx_calendar_events_range ON public.calendar_events (start_at, end_at);
CREATE INDEX idx_calendar_events_tags ON public.calendar_events USING GIN (audience_tags);

CREATE TABLE public.personal_calendar_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  note_body TEXT,
  remind_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- RLS bắt buộc: chỉ owner_user_id = auth.uid() mới được SELECT/INSERT/UPDATE/DELETE

-- ============================================================================
-- 4. PHÂN HỆ 3 — DANH MỤC 08 PHÒNG EIU, KẾ HOẠCH 06 CHẶNG, TICKETS VÀ BÌNH LUẬN @TAG
-- ============================================================================

CREATE TABLE public.campus_rooms (
  room_code VARCHAR(30) PRIMARY KEY,         -- 'B11.202', 'B3.201', 'B3.102', '204.B11', 'B10.301', '206.B06', 'SANH-B6', 'SPORT-EIU'
  name VARCHAR(200) NOT NULL,
  building_code VARCHAR(20) NOT NULL,
  min_capacity INT NOT NULL,
  max_capacity INT NOT NULL,
  available_equipment TEXT[] NOT NULL DEFAULT '{}',
  coordinating_department VARCHAR(255) NOT NULL,
  requires_external_coordination BOOLEAN NOT NULL DEFAULT true, -- FALSE riêng cho 206.B06
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE public.plan_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_code VARCHAR(60) NOT NULL,
  official_doc_number VARCHAR(100) UNIQUE,
  document_system VARCHAR(20) NOT NULL CHECK (document_system IN ('hsv-external', 'eiu-internal')),
  signature_frame_level INT CHECK (signature_frame_level IN (4, 5, 6)),
  title VARCHAR(500) NOT NULL,
  submitting_unit_id UUID NOT NULL REFERENCES public.units(id),
  event_start_at TIMESTAMPTZ NOT NULL,
  event_end_at TIMESTAMPTZ NOT NULL,
  proposed_room_code VARCHAR(30) REFERENCES public.campus_rooms(room_code),
  external_location_text VARCHAR(300),
  estimated_budget_vnd BIGINT DEFAULT 0,
  has_volunteer_days BOOLEAN DEFAULT false,
  volunteer_category volunteer_category_enum,
  base_volunteer_days NUMERIC(4,2) DEFAULT 0.00,
  is_late_3day_exception BOOLEAN DEFAULT false,
  late_exception_reason TEXT,
  requires_bgh_approval BOOLEAN NOT NULL DEFAULT true,
  status plan_workflow_status_enum NOT NULL DEFAULT 'DRAFT',
  current_version INT NOT NULL DEFAULT 1,
  bgh_round_count INT NOT NULL DEFAULT 0,
  parallel_reviews_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  bgh_feedback_history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_pdf_url TEXT,
  linked_document_id UUID REFERENCES public.official_documents(id),
  unlocked_operations_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.plan_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.plan_submissions(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  standard_filename VARCHAR(300) NOT NULL,
  file_url TEXT NOT NULL,
  revision_summary TEXT,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(plan_id, version_number)
);

CREATE TABLE public.service_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code VARCHAR(40) UNIQUE NOT NULL,   -- VD: 'TK-EVT-2026-019', 'TK-GCN-2026-036', 'TK-ROOM-2026-042'
  ticket_type ticket_type_enum NOT NULL,
  plan_id UUID REFERENCES public.plan_submissions(id) ON DELETE SET NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  requester_id UUID NOT NULL REFERENCES public.profiles(id),
  requester_unit_id UUID NOT NULL REFERENCES public.units(id),
  assigned_department_code VARCHAR(40) NOT NULL, -- 'BAN-TGPT', 'VP-HSV', 'BAN-TCXDH'
  assigned_subteam_codes TEXT[] DEFAULT '{}',
  title VARCHAR(400) NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb, -- Chi tiết đặc thù từng loại Ticket (3.2, 3.3, 3.4, 3.5)
  current_version INT NOT NULL DEFAULT 1,
  status ticket_status_enum NOT NULL DEFAULT 'SUBMITTED',
  sla_started_at TIMESTAMPTZ,                -- Dùng cho SLA 07 ngày làm việc (Luồng 3.3)
  sla_due_at TIMESTAMPTZ,
  sla_paused BOOLEAN DEFAULT false,
  authority_prefix VARCHAR(20),              -- 'TM.', 'KT.', 'TL.'
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bảng khóa khung giờ 08 Phòng EIU với ràng buộc chống trùng lịch tuyệt đối cấp CSDL
CREATE TABLE public.room_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL UNIQUE REFERENCES public.service_tickets(id) ON DELETE CASCADE,
  room_code VARCHAR(30) NOT NULL REFERENCES public.campus_rooms(room_code),
  booking_unit_id UUID NOT NULL REFERENCES public.units(id),
  reserved_range TSTZRANGE NOT NULL,         -- [setup_start_at, cleanup_end_at)
  expected_attendees INT NOT NULL,
  external_coordination_note TEXT,           -- Ghi nhận xác nhận từ Phòng Quản trị / CTSV
  confirmation_slip_code VARCHAR(60) UNIQUE, -- Mã Phiếu Xác nhận Sử dụng Phòng
  booking_status VARCHAR(30) NOT NULL CHECK (booking_status IN ('HOLD_PENDING', 'CONFIRMED', 'RELEASED', 'CANCELLED')),
  confirmed_by UUID REFERENCES public.profiles(id),
  confirmed_at TIMESTAMPTZ,
  -- Chặn cứng 2 lịch CONFIRMED trùng khung giờ trên cùng 01 phòng
  CONSTRAINT no_overlapping_confirmed_rooms
    EXCLUDE USING gist (
      room_code WITH =,
      reserved_range WITH &&
    ) WHERE (booking_status = 'CONFIRMED')
);

-- Bình luận gắn ngữ cảnh có @tag (thay thế hoàn toàn phòng chat rời)
CREATE TABLE public.contextual_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(30) NOT NULL CHECK (entity_type IN ('PLAN', 'TICKET', 'TASK', 'MEETING', 'ORG_REQUEST')),
  entity_id UUID NOT NULL,
  author_id UUID NOT NULL REFERENCES public.profiles(id),
  author_position_id UUID REFERENCES public.user_positions(id),
  comment_tag VARCHAR(30) DEFAULT 'GENERAL', -- 'CONTENT_FEEDBACK', 'FORMAT_ISSUE', 'BGH_NOTE', 'GENERAL'
  body_markdown TEXT NOT NULL,
  mentioned_user_ids UUID[] DEFAULT '{}',
  mentioned_unit_codes TEXT[] DEFAULT '{}',
  is_resolved BOOLEAN DEFAULT false,
  resolved_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. PHÂN HỆ 4 — KANBAN 04 CỘT VÀ BROADCAST GIAO VIỆC ĐỒNG LOẠT
-- ============================================================================

CREATE TABLE public.task_broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(400) NOT NULL,
  description_markdown TEXT,
  target_unit_ids UUID[] NOT NULL,           -- Danh sách 25 Chi hội / 30 CLB / Cụm mục tiêu
  due_at TIMESTAMPTZ NOT NULL,
  require_review BOOLEAN DEFAULT true,
  issuer_unit_id UUID NOT NULL REFERENCES public.units(id),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_scope_type VARCHAR(30) NOT NULL CHECK (board_scope_type IN ('DEPARTMENT', 'SUBTEAM', 'EVENT_BTC', 'GRASSROOTS_UNIT')),
  board_scope_id VARCHAR(80) NOT NULL,
  broadcast_id UUID REFERENCES public.task_broadcasts(id) ON DELETE CASCADE,
  source_type VARCHAR(30) NOT NULL DEFAULT 'MANUAL', -- 'MANUAL', 'PLAN', 'TICKET', 'MEETING', 'BROADCAST'
  source_id UUID,
  title VARCHAR(400) NOT NULL,
  description_markdown TEXT,
  status task_status_enum NOT NULL DEFAULT 'TODO',
  priority VARCHAR(20) DEFAULT 'NORMAL' CHECK (priority IN ('URGENT', 'HIGH', 'NORMAL')),
  assignee_ids UUID[] NOT NULL DEFAULT '{}',
  reviewer_id UUID REFERENCES public.profiles(id),
  unit_id UUID REFERENCES public.units(id),
  due_at TIMESTAMPTZ,
  require_review BOOLEAN DEFAULT false,
  checklist_json JSONB DEFAULT '[]'::jsonb,
  deliverable_urls TEXT[] DEFAULT '{}',
  completed_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. PHÂN HỆ 6 — CHẤT VẤN ĐIỀU 3.5, BIỂU QUYẾT CÔNG KHAI / KÍN VÀ AUDIT LOG BẤT BIẾN
-- ============================================================================

CREATE TABLE public.meeting_attendances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.units(id),
  rsvp_status VARCHAR(30) DEFAULT 'INVITED', -- 'INVITED', 'CONFIRMED', 'EXCUSED_ABSENCE', 'UNEXCUSED_ABSENCE'
  excuse_reason TEXT,
  checked_in_at TIMESTAMPTZ,
  checkin_method VARCHAR(20),                -- 'QR_SCAN', 'ONLINE_CONFIRM'
  UNIQUE(meeting_id, user_id)
);

CREATE TABLE public.meeting_interpellations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  questioner_id UUID NOT NULL REFERENCES public.profiles(id),
  target_scope VARCHAR(40) NOT NULL,         -- 'BTK', 'BCH', 'BKT', 'INDIVIDUAL_BCH'
  target_user_id UUID REFERENCES public.profiles(id),
  question_markdown TEXT NOT NULL,
  response_markdown TEXT,
  responded_by UUID REFERENCES public.profiles(id),
  responded_at TIMESTAMPTZ,
  status VARCHAR(30) DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ANSWERED', 'CLOSED_IN_MINUTES')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.meeting_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  title VARCHAR(400) NOT NULL,
  vote_mode VARCHAR(20) NOT NULL CHECK (vote_mode IN ('PUBLIC_VOTE', 'SECRET_BALLOT')),
  options_json JSONB NOT NULL DEFAULT '["Tán thành", "Không tán thành", "Ý kiến khác"]'::jsonb,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('DRAFT', 'OPEN', 'CLOSED')),
  opened_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.profiles(id)
);

-- Bảng xác nhận đã bỏ phiếu (không lưu phương án đối với SECRET_BALLOT)
CREATE TABLE public.meeting_ballot_receipts (
  vote_id UUID NOT NULL REFERENCES public.meeting_votes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  public_choice VARCHAR(200),                -- Chỉ điền nếu vote_mode = 'PUBLIC_VOTE'; luôn NULL nếu SECRET_BALLOT
  public_note TEXT,
  cast_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (vote_id, user_id)
);

-- Bảng hòm phiếu kín độc lập (TUYỆT ĐỐI KHÔNG CÓ CỘT user_id)
CREATE TABLE public.meeting_anonymous_ballots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vote_id UUID NOT NULL REFERENCES public.meeting_votes(id) ON DELETE CASCADE,
  selected_option VARCHAR(200) NOT NULL,
  submitted_bucket_minute TIMESTAMPTZ NOT NULL DEFAULT date_trunc('minute', now())
);

-- Bảng Audit Log bất biến (Append-only) phục vụ Ban Kiểm tra
CREATE TABLE public.audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id UUID NOT NULL REFERENCES public.profiles(id),
  acting_position_id UUID REFERENCES public.user_positions(id),
  acting_tier eoffice_tier_enum NOT NULL,
  action_type VARCHAR(80) NOT NULL,          -- 'PLAN_APPROVED', 'BGH_FEEDBACK', 'QĐ_ISSUED', 'SEAL_LOGGED', 'LATE_EXCEPTION_GRANTED'...
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  authority_prefix VARCHAR(20),              -- 'TM.', 'KT.', 'TL.'
  before_snapshot JSONB,
  after_snapshot JSONB,
  reason_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger chặn tuyệt đối UPDATE / DELETE trên audit_logs
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs là nhật ký bất biến, nghiêm cấm sửa hoặc xóa.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- ============================================================================
-- 7. PHÂN HỆ 7 VÀ 3.6 — KIỆN TOÀN TỔ CHỨC, KHO HỒ SƠ SỰ KIỆN VÀ WIKI
-- ============================================================================

CREATE TABLE public.organization_change_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type VARCHAR(40) NOT NULL CHECK (request_type IN ('BOARD_RESTRUCTURE', 'MEMBER_ADMISSION', 'CLUB_ESTABLISHMENT', 'CLUB_DISSOLUTION')),
  unit_id UUID NOT NULL REFERENCES public.units(id),
  payload_json JSONB NOT NULL,               -- Danh sách nhân sự kiện toàn / danh sách kết nạp xếp MSSV tăng dần
  status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED', -- 'SUBMITTED', 'TCXDH_REVIEWING', 'REVISION_REQUIRED', 'BTK_APPROVED', 'REJECTED'
  reviewed_by_tcxdh UUID REFERENCES public.profiles(id),
  approved_by_btk UUID REFERENCES public.profiles(id),
  linked_decision_id UUID REFERENCES public.official_documents(id),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.event_dossiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL UNIQUE REFERENCES public.plan_submissions(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.events(id),
  dossier_code VARCHAR(60) UNIQUE NOT NULL,
  linked_ticket_ids UUID[] DEFAULT '{}',
  linked_document_ids UUID[] DEFAULT '{}',
  final_report_url TEXT,
  payment_doc_url TEXT,
  completion_status VARCHAR(30) DEFAULT 'ACTIVE', -- 'ACTIVE', 'ARCHIVED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.wiki_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category VARCHAR(40) NOT NULL CHECK (category IN ('TEMPLATE_HSV_EXTERNAL', 'TEMPLATE_EIU_INTERNAL', 'REGULATION', 'OPERATIONS_GUIDE', 'TERM_HANDOVER')),
  title VARCHAR(300) NOT NULL,
  summary TEXT,
  file_url TEXT,
  content_markdown TEXT,
  target_tiers eoffice_tier_enum[] DEFAULT '{}',
  version_tag VARCHAR(30) DEFAULT 'v1.0',
  updated_by UUID REFERENCES public.profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 4.3. Nguyên tắc Bảo mật Row Level Security (RLS) Bắt buộc

| Bảng / Dữ liệu nhạy cảm | Quy tắc RLS PostgreSQL |
| :--- | :--- |
| **`personal_calendar_notes`** | Chỉ `owner_user_id = auth.uid()` được phép `SELECT / INSERT / UPDATE / DELETE`. Tuyệt đối không có ngoại lệ cho Cấp 6 hay BKT. |
| **`meeting_anonymous_ballots`** | `INSERT` chỉ cho phép qua RPC `cast_secret_ballot(vote_id, option)` kiểm tra tư cách đại biểu và ghi đồng thời vào `meeting_ballot_receipts` trong 01 transaction; `SELECT` tổng hợp chỉ mở khi `meeting_votes.status = 'CLOSED'`. |
| **`audit_logs`** | `INSERT` chỉ qua Security Definer Trigger / Service Role; `SELECT` chỉ mở cho 05 đồng chí Ban Kiểm tra (`is_bkt_member = true`) và báo cáo quý của BTK; `UPDATE` / `DELETE` bị chặn tuyệt đối ở tầng DB. |
| **`student_feedbacks` (nhóm `GOP_Y_CAN_BO`, `KHIEU_NAI`)** | Chỉ thành viên Ban Kiểm tra (`is_bkt_member = true`) KHÔNG nằm trong danh sách đối tượng bị phản ánh (`NOT (auth.uid() = ANY(recused_user_ids))`) mới được đọc và xử lý. |
| **`plan_submissions` và `service_tickets`** | Cơ sở Hội (`Cấp 3`) chỉ đọc/sửa hồ sơ của `requester_unit_id` của mình; Cụm trưởng (`Cấp 4B`) đọc toàn bộ đơn vị trong Cụm; Ban Chuyên môn (`4C`, `4D`), `BKT` (`5`) và `BTK` (`6`) đọc theo chức năng quản trị. |

### 4.4. Blueprint Giao diện TypeScript (`src/types/eoffice.ts`) và Client State Prototype

Phục vụ phát triển nhanh giai đoạn Prototype (lưu trữ an toàn trên `localStorage` tương thích `src/lib/portal-storage.ts` trước khi kết nối Supabase Postgres):

```ts
export type EOfficeTier =
  | 'TIER_2_COLLABORATOR'
  | 'TIER_3_GRASSROOTS_EXEC'
  | 'TIER_4A_SUBTEAM'
  | 'TIER_4B_TCXDH_CLUSTER'
  | 'TIER_4C_TGPT_WINGS'
  | 'TIER_4D_OFFICE_206'
  | 'TIER_5_BCH_BKT'
  | 'TIER_6_STANDING_BTK';

export type CampusRoomCode =
  | 'B11.202'
  | 'B3.201'
  | 'B3.102'
  | '204.B11'
  | 'B10.301'
  | '206.B06'
  | 'SANH-B6'
  | 'SPORT-EIU';

export type CalendarLayerType =
  | 'EVENT'
  | 'MEETING'
  | 'TASK_SLA_DEADLINE'
  | 'ROOM_AND_ASSET'
  | 'PERSONAL_PRIVATE';

export type EOfficeModuleId =
  | 'desk'          // Phân hệ 1: Bàn làm việc Cá nhân và Thông tin Điều hành
  | 'calendar'      // Phân hệ 2: Lịch Công tác Thông minh (Smart Calendar)
  | 'approvals'     // Phân hệ 3: Trung tâm Xét duyệt Hồ sơ và Ticket (3.1 – 3.6)
  | 'tasks'         // Phân hệ 4: Quản lý Đầu việc (Kanban 04 Cột và Broadcast)
  | 'event-ops'     // Phân hệ 5: Trạm Vận hành Sự kiện và QR Check-in Động
  | 'meetings-bkt'  // Phân hệ 6: Hội họp Không giấy và Giám sát Ban Kiểm tra
  | 'archive-wiki'  // Phân hệ 7: Văn thư Số 02 Hệ thống, Kho Hồ sơ và Wiki
  | 'my-unit';      // Phân hệ 8: Không gian Quản trị Cơ sở (Đơn vị của tôi)

export interface EOfficeClientStoreState {
  schemaVersion: 2;
  roleScopeMode: 'ACTIVE_ROLE' | 'ALL_MY_ROLES';
  showSchoolWideCalendarLayer: boolean;
  directivesAckMap: Record<string, { acknowledgedAt: string; unitCode: string }>;
  personalCalendarNotes: Array<{
    id: string;
    ownerUserId: string;
    title: string;
    remindAt: string;
    isCompleted: boolean;
  }>;
  planSubmissions: Record<string, unknown>;     // Trạng thái 06 chặng + vòng lặp BGH + phiên bản v1..vn
  serviceTickets: Record<string, unknown>;      // Luồng 3.2, 3.3, 3.4, 3.5
  roomBookings: Record<string, unknown>;        // Khóa lịch 08 Phòng EIU
  tasks: Record<string, unknown>;               // Kanban 4 cột + Broadcast 25 CH / 30 CLB
  qrCheckinSessions: Record<string, unknown>;   // Phiên điểm danh QR động và danh sách sạch
  meetingsState: Record<string, unknown>;       // Điểm danh, Chất vấn Điều 3.5, Biểu quyết công khai/kín
  auditLogs: Array<Record<string, unknown>>;    // Append-only cho Ban Kiểm tra
}
```

### 4.5. Sơ đồ Định tuyến (`/workspace`) và Tương thích Ngược

| Mã Phân hệ mới | Đường dẫn / Query chuẩn | Ánh xạ từ `WorkspaceModuleId` cũ (`src/lib/workspace-config.ts`) |
| :--- | :--- | :--- |
| `desk` | `/workspace?module=desk` (mặc định) | Thay thế `overview` — nâng cấp thành Bố cục Kép + Chỉ đạo Nội bộ + Danh bạ |
| `calendar` | `/workspace?module=calendar` | Phân hệ mới — Smart Calendar 04 lớp + Ghi chú riêng tư + Cảnh báo trùng lịch |
| `approvals` | `/workspace?module=approvals&flow=plan\|event\|gcn\|media\|office\|org` | Hợp nhất và chuyên môn hóa `certificates`, `sv5t`, quy trình kế hoạch của `documents`, yêu cầu `office` (đã bỏ lịch trực) |
| `tasks` | `/workspace?module=tasks` | Phân hệ mới — Kanban 04 cột + Broadcast 25 Chi hội / 30 CLB |
| `event-ops` | `/workspace?module=event-ops` | Tách chuyên sâu từ `certificates` và `tgpt` thành Trạm QR Check-in động |
| `meetings-bkt` | `/workspace?module=meetings-bkt` | Nâng cấp từ `meetings` — thêm Chất vấn Điều 3.5, Bỏ phiếu kín và Bảng giám sát BKT |
| `archive-wiki` | `/workspace?module=archive-wiki` | Nâng cấp từ `documents` — Văn thư 02 hệ thống, Kho Hồ sơ sự kiện và Wiki chuyển giao |
| `my-unit` | `/workspace?module=my-unit` | Hợp nhất `collective` và mở rộng thành không gian quản trị trọn gói 25 Chi hội / 30 CLB / Đội |

---

## CHƯƠNG 5 — 03 PHƯƠNG ÁN THIẾT KẾ GIAO DIỆN PROTOTYPE

Cả 03 phương án dưới đây đều tuân thủ tuyệt đối bản sắc **"70% Di sản Học thuật EIU × 30% Bản sắc Thanh niên HSV"** (`DESIGN.md`), sử dụng góc vuông kiến trúc `0px`, hệ màu Navy `#02294E` / `#133F68` / `#0054A6` / `#C10230` / `#FCB900` / `#51803A` / `#A68556`, 03 font `Montserrat` + `Be Vietnam Pro` + `Crimson Text`, **không có `&` trong nhãn tiếng Việt**, **không có lịch trực `206.B06`**, **không có chat rời**, **không có KPI chấm điểm**.

---

### 5.1. Phương án A — `Command Split` (Bố cục Điều hành Kép Toàn cảnh)

- **Triết lý Bố cục:** Mô phỏng bàn chỉ huy học thuật trang nghiêm — kết hợp thanh điều hướng dọc cố định bên trái (`240px`, thu gọn về `68px` khi mở Lịch hoặc Kanban) với màn hình chính chia đôi cân bằng giữa **Hàng đợi Việc cần giải quyết** (trái 62%) và **Lịch tuần 7 ngày tới** (phải 38%).

```text
+---------------------------------------------------------------------------------------------------+
| [EIU | HSV] E-OFFICE HSV EIU         [Context Switcher: Cấp 6 / 4B / 3 v]  [Hồ sơ] [Cổng chính]  |  <- #02294E, border-b #A68556
+--------------------+------------------------------------------------------------------------------+
| NGỮ CẢNH ĐANG CHỌN | [CHỈ ĐẠO NỘI BỘ KHẨN] Triệu tập Giao ban Quý IV...     [Đã nắm thông tin]   |
| [Cấp 4B] Ban TC-XDH+------------------------------------------------------+-----------------------+
| ------------------ | [Theo vai trò đang chọn | Gộp tất cả vai trò (3)]    | LỊCH TUẦN 7 NGÀY TỚI  |
| > Bàn làm việc     |                                                      | [+ Ghi chú] [Mở Lịch] |
|   Lịch công tác    | [4 Ô Tải Vận hành: Chờ duyệt | Sắp SLA | Tuần | Đọc] |                       |
|   Duyệt và Ticket  |                                                      | HÔM NAY — 05.12.2026  |
|   Đầu việc Kanban  | DANH SÁCH VIỆC CẦN GIẢI QUYẾT CỦA TÔI                | |#0054A6| 07:30 Hiến  |
|   Trạm QR Sự kiện  | [Tất cả][Cần duyệt][Sắp quá SLA][Trả sửa][Đầu việc]  |         máu (Sảnh B6) |
|   Họp và Ban KT    | ---------------------------------------------------- | |#C10230| 14:00 Họp   |
|   Văn thư và Wiki  | [ĐỎ SLA] [GCN] Ngày hội SV Khỏe — Còn 2 ngày làm việc|         BTK (206.B06) |
|   Đơn vị của tôi   |          VP 206.B06 • [Xem nhanh] [Mở chi tiết]      |                       |
|                    | [VÀNG]   [KH v2] Workshop An toàn mạng (BGH góp ý)   | NGÀY MAI — 06.12.2026 |
| ------------------ |          CLB SV5T • [Xem nhanh] [Duyệt nhanh]        | |#51803A| 08:00 Khóa  |
| [Danh bạ Cán bộ]   | [XANH]   [PHÒNG] Đặt Hội trường B11.202 — Diễn đàn   |         phòng B3.102  |
+--------------------+------------------------------------------------------+-----------------------+
                                                                             [Preview Drawer trượt ->]
```

- **Đặc trưng Nhận diện:** Sidebar `#02294E` chữ `#DED1BE` có vạch đứng active `#FCB900` dày `3px`; mỗi mục trong danh sách có mã số định danh `Crimson Text` và góc vuông `0px`; bấm bất kỳ dòng việc hay mục lịch nào mở `Preview Drawer` bên phải `440px` không làm mất ngữ cảnh.
- **Điểm mạnh:** Cân bằng nhất cho mọi cấp độ (từ Cấp 3 đến Cấp 6); nhìn thấy đủ 08 phân hệ 1-chạm và giữ đúng tinh thần Bố cục Kép của Phân hệ 1 ngay lần đầu mở trang.
- **Đánh đổi:** Trên màn hình laptop nhỏ (`1280px`), cần cơ chế tự động thu gọn Sidebar (`68px`) khi người dùng chuyển sang Phân hệ 2 (Smart Calendar) hoặc Phân hệ 4 (Kanban 4 cột).

---

### 5.2. Phương án B — `Pipeline Deck` (Bố cục Dây chuyền Hồ sơ và Trạng thái Liên thông)

- **Triết lý Bố cục:** Loại bỏ hoàn toàn Sidebar dọc để giải phóng **100% chiều rộng (`max-w-[1360px]`)** cho dữ liệu ngang (Dây chuyền Kế hoạch 06 chặng có vòng lặp BGH, Bảng Kanban 04 cột, Ma trận Broadcast 25 Chi hội / 30 CLB, Lịch Smart Calendar 7 cột). Sử dụng thanh điều hướng ngang 2 tầng kiểu cổng học thuật EIU.

```text
+---------------------------------------------------------------------------------------------------+
| [EIU | HSV] E-OFFICE HSV EIU         [Context Switcher v]  [Gộp đa vai trò] [Hồ sơ] [Cổng chính] |  <- #02294E
+---------------------------------------------------------------------------------------------------+
| [Bàn làm việc] | [Lịch công tác] | [Duyệt và Ticket (6)] | [Đầu việc] | [Sự kiện QR] | [Họp/BKT]  |  <- #FFFFFF, active border-b-2 #C10230
|                                                                       | [Văn thư/Wiki] | [Đơn vị] |
+---------------------------------------------------------------------------------------------------+
| ĐƯỜNG ỐNG KẾ HOẠCH VÀ TICKET ĐANG CHẠY (ACTIVE PIPELINES)                                         |
| +-------------------------------+ +-------------------------------+ +---------------------------+ |
| | KH Workshop An toàn mạng (v2) | | GCN Ngày hội Sinh viên Khỏe   | | Đặt Hội trường B11.202    | |
| | [1]✓ [2]✓ [3]✓ [4]✓ [5:BGH↻] | | [DS]✓ [VP: Còn 4 ngày SLA]    | | [Check]✓ [VP đối ngoại..] | |
| +-------------------------------+ +-------------------------------+ +---------------------------+ |
+-------------------------------------------------------------------+-------------------------------+
| DANH SÁCH VIỆC CẦN GIẢI QUYẾT CỦA TÔI (60%)                       | LỊCH TUẦN 7 NGÀY TỚI (40%)    |
| (Hàng đợi SLA + Chỉ đạo nội bộ chưa xác nhận)                     | (4 lớp màu + Ghi chú cá nhân) |
+-------------------------------------------------------------------+-------------------------------+
```

- **Đặc trưng Nhận diện:** Nhấn mạnh dải thẻ **Stepper ngang (`Active Pipelines`)** cho thấy trực quan từng kế hoạch đang đứng ở chặng nào trong 06 chặng hay đang quay vòng góp ý BGH; thanh tiến độ SLA 07 ngày hiển thị đậm bằng `Crimson Text` và thanh màu `#0054A6` / `#EEB31D` / `#C10230`.
- **Điểm mạnh:** Không gian chiều ngang rộng tối đa cho Smart Calendar, Kanban 4 cột và bảng đối soát Phụ lục 1; kế thừa tự nhiên tư duy Top Navigation của `eiu.edu.vn`.
- **Đánh đổi:** Thanh 08 mục ngang cần gom gọn nhóm hoặc cuộn ngang tinh tế trên màn hình `< 1200px`; cảm giác thiên về bảng điều hành quy trình hơn là hộp thư tốc độ cao.

---

### 5.3. Phương án C — `Inbox First` (Bố cục Hộp thư Tác vụ Tập trung 03 Cột)

- **Triết lý Bố cục:** Tối ưu tuyệt đối cho tốc độ xử lý hồ sơ và ra quyết định liên hoàn (phong cách ứng dụng xử lý nghiệp vụ hiện đại kết hợp đường nét vuông sắc EIU). Thanh Icon Rail siêu mảnh `64px` ngoài cùng bên trái, tiếp theo là Danh sách Tác vụ (`340px`), và Khung Chi tiết + Phê duyệt + Bình luận `@tag` rộng nhất ở giữa-phải (kèm ngăn Lịch tuần 7 ngày ghim thu gọn bên phải trên màn hình rộng `>= 1440px`).

```text
+----+----------------------------------------------------------------------------------------------+
|EIU | E-OFFICE HSV EIU  |  [Context Switcher: Cấp 6 — Chủ tịch v]  [Gộp vai trò]  [Lịch 7 ngày >] |
+----+-------------------------------+----------------------------------------------+---------------+
|[1] | VIỆC CẦN GIẢI QUYẾT (12)      | [KH v2] Workshop Nhận diện Lừa đảo Không gian| LỊCH 7 NGÀY   |
|[2] | [Tất cả][Cần duyệt][SLA][Họp] | Đơn vị: CLB SV5T • Chặng 5: Vòng lặp BGH     | 05.12         |
|[3] | ============================= | -------------------------------------------- | |#0054A6|     |
|[4] |   [ĐỎ] GCN Ngày hội SV Khỏe   | [Tóm tắt và So sánh v1/v2] [Bình luận (4)]   | 07:30 Hiến máu|
|[5] |   SLA còn 2 ngày • VP 206.B06 |                                              | |#C10230|     |
|[6] | ----------------------------- | • Ý kiến BGH (02/12): Điều chỉnh mục kinh phí| 14:00 Họp BTK |
|[7] | > [VÀNG] KH Workshop (v2)     | • BTC đã cập nhật v2: Đã bỏ mục in ấn giấy   | 06.12         |
|[8] |   Chờ BTK duyệt lại trình BGH | • Tệp: 26.12.03 [HSV] [XX-KH] Workshop...docx| |#51803A|     |
|    | ----------------------------- |                                              | 08:00 B3.102  |
|[DB]|   [XANH] Đặt phòng B11.202    | [Bình luận nhanh @Nguyễn Mỹ Hạnh...]         |               |
|    |   CLB Honors • Không trùng    | -------------------------------------------- | [+ Ghi chú]   |
|    | ----------------------------- | [Trả sửa BTC] [Duyệt và Tiếp tục trình BGH]  |               |
+----+-------------------------------+----------------------------------------------+---------------+
```

- **Đặc trưng Nhận diện:** Loại bỏ hoàn toàn thao tác mở/đóng trang liên tục khi duyệt hàng chục hồ sơ SV5T, Ticket GCN hay Kế hoạch; nút hành động quyết định (`Duyệt`, `Trả sửa`, `Chuyển BGH`) luôn ghim cố định ở thanh chân khung chi tiết (Sticky Decision Bar).
- **Điểm mạnh:** Tốc độ xử lý nhanh nhất cho Thường trực BTK, Văn phòng `206.B06` và Hội đồng SV5T khi vào mùa cao điểm; Bình luận `@tag` luôn hiện ngay cạnh nội dung hồ sơ.
- **Đánh đổi:** Thanh Icon Rail `64px` đòi hỏi Tooltip rõ ràng cho cán bộ mới làm quen; trên màn hình `< 1440px`, cột `Lịch tuần 7 ngày tới` phải chuyển thành Drawer bật/tắt thay vì mở song song mặc định.

---

### 5.4. Ma trận So sánh 03 Phương án và Đề xuất Triển khai

| Tiêu chí đánh giá | Phương án A — `Command Split` | Phương án B — `Pipeline Deck` | Phương án C — `Inbox First` |
| :--- | :---: | :---: | :---: |
| **Hiển thị Bố cục Kép (Việc cần làm + Lịch 7 ngày) ngay màn hình chính** | ★★★★★ (Tự nhiên nhất) | ★★★★☆ | ★★★☆☆ (Cần màn hình ≥ 1440px) |
| **Độ dễ hiểu với 55+ Cơ sở Hội (Cấp 2–3) lần đầu sử dụng** | ★★★★★ (Nhãn chữ rõ ràng) | ★★★★★ (Giống cổng EIU) | ★★★☆☆ (Icon rail cần làm quen) |
| **Tốc độ duyệt hàng loạt hồ sơ (BTK / VP `206.B06` / SV5T)** | ★★★★☆ (Qua Preview Drawer) | ★★★☆☆ | ★★★★★ (Không chuyển trang) |
| **Không gian cho Smart Calendar, Kanban 4 cột và Bảng Phụ lục 1** | ★★★★☆ (Thu gọn Sidebar) | ★★★★★ (Rộng toàn màn hình) | ★★★★★ (Rail chỉ 64px) |
| **Tương thích Mobile / Tablet (44px touch target)** | ★★★★☆ (Drawer trượt) | ★★★★☆ (Menu tab) | ★★★☆☆ (Phải gộp 3 cột về 1) |

> [!TIP]
> **Khuyến nghị Kiến trúc Kết hợp (Recommended Hybrid Direction):**
> Nên ưu tiên triển khai **Phương án A (`Command Split`)** làm **Khung Vỏ Mặc định Toàn Hệ thống** (có nút thu gọn Sidebar về `68px` khi vào Smart Calendar và Kanban 4 cột), đồng thời áp dụng mẫu **Split Review Pane của Phương án C (`Inbox First`)** riêng bên trong màn hình **Phân hệ 3 (Trung tâm Xét duyệt)** và **Tab 4 Phân hệ 8 (Hàng đợi Sơ duyệt Cấp 1)**, cùng thanh **Stepper 06 Chặng của Phương án B (`Pipeline Deck`)** ở đầu mỗi chi tiết Kế hoạch. Sự kết hợp này giữ được độ thân thiện cao nhất cho Cơ sở Hội đồng thời đạt tốc độ duyệt tối đa cho Ban Thư ký và Văn phòng `206.B06`.

---

## CHƯƠNG 6 — KỊCH BẢN KIỂM THỬ LIÊN THÔNG VÀ TIÊU CHUẨN NGHIỆM THU

### 6.1. 06 Kịch bản Kiểm thử Đầu – Cuối (End-to-End Scenarios)

1. **E2E-01 — Trọn vòng đời Kế hoạch 06 Chặng có Vòng lặp BGH và Mở khóa Ticket:**
   - Đ/c `Nguyễn Mai Gia Tường` (đứng vai trò **Cấp 3 — Chủ nhiệm CLB Cộng đồng SV5T**) nộp Kế hoạch `v1` xin công nhận Ngày tình nguyện trước 05 ngày → Đ/c `Nguyễn Mỹ Hạnh` (**Cấp 4B — Cụm trưởng 30 CLB**) và Ban TG-PT góp ý song song → Đ/c `Lê Thị Hải Yến` (**Cấp 4D — Phó Chánh VP Văn thư**) rà soát thể thức đạt → Đ/c `Trương Châu Phước Lộc` (**Cấp 6 — Chủ tịch**) duyệt chuyển **`Tiếp tục trình BGH nhà trường`** → Ghi nhận BGH góp ý chỉnh sửa kinh phí → Hồ sơ quay về CLB SV5T nộp **`v2`** → Trình BTK duyệt lại → Tiếp tục trình BGH → BTK chuyển **`Đã được phê duyệt`** → Kiểm chứng tự động cấp số `[NN-KH]` vào Phân hệ 7, ghi lên Smart Calendar (`#0054A6`) và mở khóa tạo Ticket 3.2–3.5.
2. **E2E-02 — Đặt 08 Phòng EIU và Chặn Trùng lịch Thông minh:**
   - CLB Honors đặt **`Hội trường Lớn B11.202`** khung `07:30 – 11:30 ngày 28/12/2026` → Văn phòng `206.B06` ghi xác nhận đối ngoại Phòng Quản trị → Chánh VP `Nguyễn Mỹ Hạnh` (`TL. BTK`) duyệt chốt → Phòng `B11.202` tự khóa trên Smart Calendar (`#51803A`) và xuất Phiếu Xác nhận. Ngay sau đó, Chi hội `25CNTT01` thử đặt trùng khung `09:00 – 11:00 ngày 28/12/2026` tại `B11.202` → Kiểm chứng hệ thống **chặn cứng** và tự gợi ý phòng trống tương đương (`Sảnh Tòa nhà B6` hoặc `Hội trường B3.201`).
3. **E2E-03 — Đăng tải `/su-kien` → QR Check-in Động → Ticket GCN SLA 07 Ngày → `/portal` và `/tra-cuu-gcn`:**
   - Từ KH đã duyệt, BTC gửi Ticket 3.2 → Mảng Phong trào setup và Thường trực duyệt Publish → Kiểm chứng sự kiện hiện trên `/su-kien` kèm `+1 ĐRL` và mở Trạm QR Check-in (Phân hệ 5) → Quét check-in 05 sinh viên (có hệ số `×3`, `×2`, `×1`) → Bấm `Xuất danh sách sạch sang Ticket GCN` (kiểm chứng tự xếp tăng dần MSSV 10 chữ số) → Văn phòng kiểm tra và khởi chạy đồng hồ SLA 07 ngày làm việc (bỏ T7, CN) → Thường trực ký ban hành QĐ (kiểm chứng chặn tự ký nếu Chủ tịch có tên trong danh sách) → Kiểm chứng E-Certificate (hiển thị `(Đã ký)` + mã QR) đẩy ngay về `/portal?tab=activities`, cộng ngày TN vào `/portal?tab=sv5t` và tra cứu hợp lệ tại `/tra-cuu-gcn`.
4. **E2E-04 — Chuyển Ngữ cảnh 1-chạm và Công tắc Gộp Lịch Đa vai trò:**
   - Đ/c `Trần Thị Thu Huyền` đăng nhập, đứng ở vai trò `Cấp 3 — Chi hội trưởng 25CNTT01` → thấy Phân hệ 8 `Đơn vị của tôi` và chỉ việc của Chi hội `25CNTT01` → Bật công tắc `Gộp tất cả vai trò kiêm nhiệm` tại Smart Calendar → thấy đồng thời lịch họp BTK, lịch thẩm định Ngày TN (Ban TC-XDH), lịch họp BKT và lịch Chi hội `25CNTT01` phân biệt bằng màu và nhãn vai trò → Bấm nút xuất `.ics` hợp lệ.
5. **E2E-05 — Hội họp Không giấy, Chất vấn Điều 3.5, Bỏ phiếu Kín và Giám sát Ban Kiểm tra:**
   - Mở Kỳ họp BCH Quý IV/2026 → Điểm danh QR đạt túc số $13/15$ → UV BCH gửi Chất vấn theo Điều 3.5 QĐ 23 và nhận giải trình lưu vào Biên bản → Mở 01 phiên `Bỏ phiếu kín` hiệp thương nhân sự → Kiểm chứng bảng `meeting_anonymous_ballots` không chứa bất kỳ `user_id` nào nhưng vẫn chặn bỏ phiếu lần 2 qua `meeting_ballot_receipts` → Tách kết luận họp thành Đầu việc Kanban (Phân hệ 4) → Kiểm chứng Đ/c `Trần Nguyễn Quỳnh Trân` (BKT) xem được toàn bộ Audit Log bất biến và không thể xóa/sửa bản ghi nào.
6. **E2E-06 — Giao việc Đồng loạt (Broadcast) 25 Chi hội và Sơ duyệt Cấp 1 Thi đua:**
   - Ban TC-XDH gửi Broadcast `"Rà soát danh sách đăng ký phấn đấu Sinh viên 5 tốt Học kỳ I"` tới toàn bộ **25 Chi hội** → Kiểm chứng 25 thẻ con tự xuất hiện tại Phân hệ 8 của từng Chi hội → Chi hội `25CNTT01` hoàn thành đầu việc và thực hiện Sơ duyệt Cấp 1 cho hồ sơ SV5T từ `/portal?tab=applications` → Trạng thái hồ sơ cập nhật tức thì trên `/portal` và chảy sang hàng đợi Cấp 2 của Ban TG-PT.

### 6.2. Cổng Kiểm định Bắt buộc Trước khi Nghiệm thu (Verification Gates)

| STT | Tiêu chí Kiểm định | Điều kiện Đạt (Pass Gate) |
| :---: | :--- | :--- |
| **01** | **Loại trừ tuyệt đối Lịch trực VP `206.B06`** | Tìm kiếm toàn mã nguồn UI, schema và seed data cho `DUTY_SHIFT`, `trực văn phòng`, `ca trực` trong phạm vi E-Office mới trả về **0 kết quả nghiệp vụ**. |
| **02** | **Không phòng chat rời và Không chấm điểm KPI** | **0** thành phần chat room/DM độc lập; **0** điểm số KPI hay bảng xếp hạng năng suất cá nhân cán bộ. |
| **03** | **Quy chuẩn tiếng Việt không dùng `&`** | **0** ký tự `&` xuất hiện trong bất kỳ nhãn giao diện, tiêu đề, menu, nút bấm, tab hoặc badge tiếng Việt nào của `/workspace`. |
| **04** | **Chuẩn hóa 08 Phòng EIU và Danh bạ Khóa II** | Khớp 100% 08 mã phòng chuẩn (`B11.202`, `B3.201`, `B3.102`, `204.B11`, `B10.301`, `206.B06`, `SANH-B6`, `SPORT-EIU`), 20 cán bộ chủ chốt `STAFF_MEMBERS`, 25 Chi hội và 30 CLB/Đội. |
| **05** | **Quy chuẩn Văn bản 02 Hệ thống và Quy tắc Tên File** | Xác thực tự động định dạng `YY.MM.DD [HSV] [{Số}-{Viết tắt}] {Trích yếu}.docx` và phân biệt rõ `hsv-external` (`TM.`/`KT.`/`TL.`) với `eiu-internal` (Khung 4/5/6 chữ ký). |
| **06** | **Tuân thủ `DESIGN.md` và Trợ năng WCAG 2.1 AA** | Góc vuông `0px`, đúng bảng màu EIU × HSV, đúng 03 bộ font (`Montserrat`, `Be Vietnam Pro`, `Crimson Text`), nút mobile $\ge 44\text{px}$, tôn trọng `prefers-reduced-motion`. |

---

> **TÀI LIỆU BÀN GIAO CHO ĐỘI NGŨ PHÁT TRIỂN VÀ PROTOTYPE:**  
> Bản đặc tả `docs/04_EOFFICE_SPEC.md` là nguồn chân lý duy nhất (Single Source of Truth) cho toàn bộ quá trình dựng Prototype và triển khai sản xuất E-Office HSV EIU 2.0. Mọi cập nhật schema khi nối Supabase bắt buộc đối chiếu đồng bộ lại với `docs/03_DATABASE_SCHEMA.md` và `docs/01_PRD.md`.
