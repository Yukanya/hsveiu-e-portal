# BỘ QUY CHUẨN THIẾT KẾ CỐT LÕI (EIU × HSV DESIGN SPECIFICATION)
**Quy chuẩn Chuẩn hóa Toàn diện từ Kiến trúc Đại học Quốc tế Miền Đông (`eiu.edu.vn`) kết hợp Bản sắc Số Hội Sinh viên Khóa II (2026 – 2028)**

---

## 1. Triết lý Hòa phối Thương hiệu: "70% Di sản Học thuật EIU × 30% Bản sắc Thanh niên HSV"

1. **Đồng bộ Hệ sinh thái Đại học Quốc tế Miền Đông (70% EIU Heritage):**
   - Kế thừa trọn vẹn khung lưới kiến trúc góc vuông **`0px` (`rounded-none` / `rounded-xs`)**.
   - Hệ màu Xanh Navy học thuật chuẩn xác:
     - `#02294E` (Midnight Deep Navy — Nền Hero chuyên sâu, nền Carousel SV5T, thẻ tiêu điểm).
     - `#133F68` (Institutional Navy — Tiêu đề Section H1/H2, thanh khẩu hiệu, nền Footer học thuật).
     - `#144069` (Dropdown Panel Navy — chuẩn `post-5773.css` của `eiu.edu.vn`).
   - Sắc màu đồng hành trang trọng: Vàng đồng `#A68556` (viền nóc, hover menu), Kem `#EAE3D2` (nền hover pill), Cát ngà `#DED1BE` (chữ Chân trang).
   - **Footer học thuật font có chân `Crimson Text` `14px – 17px` màu `#DED1BE`**.
2. **Bản sắc Chuyển đổi số Hội Sinh viên (30% HSV Youth Identity):**
   - Đưa **Xanh biểu trưng Hội Sinh viên (`#0054A6`)** và **Cyan Điểm nhấn (`#00BCFF` — `--eiu-cyan-badge`)** vào huy hiệu chuyên mục, thanh tiến độ rèn luyện SV5T, chỉ báo đăng ký sự kiện, thẻ Hội viên số và đồ họa tiêu đề thẻ.
   - Điểm nhấn **Đỏ đô EIU (`#C10230`)** trên khối đa giác cắt xiên $91^\circ$ tại Hero, tab đang chọn, gạch chân section và nhãn cảnh báo.
   - Điểm nhấn **Vàng hổ phách (`#FCB900`)** cho các nút hành động chính (CTA Gateway), chữ tiêu đề phụ nghệ thuật ("Sinh viên 5 tốt"), nhãn "TIÊU ĐIỂM" và thanh tiến độ active.
3. **Tinh gọn – Chính xác – Không lặp tiêu đề (Zero Redundancy):**
   - Cấm tuyệt đối việc dùng hộp màu trơn in lặp lại tiêu đề thẻ 2 lần. Mỗi thẻ sử dụng **Card Header Đồ họa Kiến trúc (Architectural Graphic Header, chiều cao `h-36`)** hiển thị mã đơn vị/chuyên mục và chỉ số định lượng nổi bật (`+5.0 Ngày TN`, `Top 10%`, `120 TV`, `05 TH11`), còn tiêu đề chính chỉ xuất hiện **đúng 01 lần** ở thân thẻ.
4. **Định danh Thương hiệu Kép Đồng bộ:**
   - Trên Sticky Header: `[Logo EIU] | [Logo HSV] HỘI SINH VIÊN / STUDENT ASSOCIATION`.
   - Trên Footer: Cụm logo EIU trắng song hành cùng Biểu trưng HSV với slogan nhiệm kỳ: *“Trí sáng - Đồng tâm - Vươn tầm - Cất cánh”*.

---

## 2. Hệ Màu Quy Chuẩn (Chromatic Architecture)

| Nhóm Vai trò | Mã Hex | Nguồn gốc & Quy tắc Ứng dụng Bắt buộc |
| :--- | :--- | :--- |
| **EIU Midnight Navy** | `#02294E` | **Màu nền chiều sâu**: Nền Hero chính, nền Phân vùng Carousel SV5T, thẻ bài viết tiêu điểm 01, Header thẻ sự kiện. |
| **EIU Institutional Navy** | `#133F68` | **Màu xương sống**: Nền Footer học thuật, màu chữ tiêu đề H1/H2/H3, thanh slogan học thuật, đường viền active. |
| **EIU Dropdown Navy** | `#144069` | **Màu menu & bento phụ**: Nền Dropdown Menu (chuẩn `post-5773.css`), bài viết phụ 02 trong lưới Magazine, thẻ Bento Cán bộ. |
| **HSV Signature Youth Blue** | `#0054A6` | **Màu nhận diện Hội Sinh viên**: Nhãn chuyên mục, thanh tiến độ SV5T/Sự kiện, liên kết hành động, thẻ Bento SV5T. |
| **HSV Cyan Digital Accent** | `#00BCFF` | **Điểm nhấn kỹ thuật số**: Nhãn chuyên mục trên nền tối, chip trạng thái số, vạch dẫn hướng menu. |
| **EIU Crimson** | `#C10230` | **Đỏ đô EIU**: Khối đa giác nghiêng trên Banner, Tab/Filter pill đang chọn, gạch chân tiêu đề section (`w-12 h-1`), cảnh báo SLA. |
| **Active Amber / Gold** | `#FCB900` | **Vàng hổ phách hành động**: Nút CTA chính ("ĐĂNG NHẬP SỔ TAY", "Đọc ngay"), chữ nghệ thuật Serif ("Sinh viên 5 tốt"), nhãn "TIÊU ĐIỂM", huy hiệu Sao vàng. |
| **EIU Academic Sand** | `#A68556` | **Vàng đồng học thuật**: Viền nóc thẻ (`border-t-4 border-[#A68556]`), viền dropdown, hover menu chính, icon MapPin/Clock. |
| **EIU Light Sand** | `#EAE3D2` | **Kem học thuật**: Nền hover các nút pill bộ lọc, nền thẻ thông tin phụ. |
| **EIU Footer Cream** | `#DED1BE` | **Chữ nền tối**: Chữ `Crimson Text` trên Footer `#133F68` (đảm bảo độ tương phản WCAG AA $\ge 4.5:1$). |
| **EIU Bento Semantic Tiles** | `#51803A`<br>`#EEB31D`<br>`#B44625` | `#51803A` (Xanh Campus): Thẻ CLB, nhãn "Đang mở đăng ký", sự kiện $\ge 100\%$.<br>`#EEB31D` (Hổ phách): Sự kiện đạt 85–99% chỗ.<br>`#B44625` (Cam đất): Cá nhân SV5T tiêu biểu. |
| **Nền Nhịp điệu (Surfaces)** | `#FFFFFF`<br>`#F5F5F5` | Xen kẽ có chủ đích giữa các Section (`#FFFFFF` ↔ `#F5F5F5` ↔ `#02294E`), đường viền chuẩn `#E2E8F0` / `border-slate-200/90`. |

---

## 3. Hệ Thống Chữ Viết 3 Bộ Font Chuẩn (Typography Scale)

Toàn bộ hệ thống Cổng thông tin & E-Office HSV EIU chỉ sử dụng duy nhất 03 bộ font chữ:

| Nhóm chức năng | Font Family | Weights | Cỡ chữ & Quy cách Hiển thị |
| :--- | :--- | :--- | :--- |
| **1. Heading, Menu & CTA** | `Montserrat`<br>(`font-eiu-display`) | `500, 600, 700, 800` | Banner H1: `24px – 32px` Extrabold<br>Section H2: `20px – 26px` Bold IN HOA kèm gạch đỏ đô `#C10230`<br>Card H3: `15.5px – 18px` Bold (`line-clamp-2 break-words`)<br>Main Nav: `13px – 14px` Bold<br>Badges / Tags: `10.5px – 11.5px` Extrabold IN HOA |
| **2. Nội dung, Form & Bảng biểu** | `Be Vietnam Pro`<br>(`font-sans`) | `400, 500, 600, 700` | Cỡ chữ nền chuẩn: **`14px`** (`line-height: 1.65`), tối ưu dấu tiếng Việt trong văn bản pháp lý, bài viết, biểu mẫu tác nghiệp và bảng dữ liệu E-Office.<br>Mô tả thẻ: `12.5px – 13px` (`text-slate-600 line-clamp-3`). |
| **3. Footer Học thuật & Mã số / Số liệu** | `Crimson Text`<br>(`font-eiu-serif` / Serif) | `400, 600, 700` | Chân trang học thuật: **`14px – 17px`** màu `#DED1BE` chuẩn `post-157.css`.<br>Tiêu đề nghệ thuật: `italic font-bold text-[#FCB900]` (cỡ chữ $\times 1.18$ font chính).<br>Số thứ tự Magazine Editorial: `text-4xl – 6xl font-light` (`WebkitTextStroke: 1.5px`).<br>Đồng thời **thay thế toàn bộ font `JetBrains Mono`** cho MSSV 10 chữ số, Số hiệu văn bản (`28/QĐ-HSV`), Mã đơn vị (`25CNTT01`), điểm GPA và chỉ số KPI. |

### 3.1. Chữ và số trong giao diện

Áp dụng [quy tắc cân bằng cỡ chữ trong DESIGN.md](../DESIGN.md#31-cân-bằng-kích-thước-khi-đặt-chữ-có-chân-cạnh-chữ-không-chân) cho cả ba khu vực. Đặt cỡ gốc trên nhãn hoặc ô chứa. Chỉ gắn một lớp `eiu-serif-number`, `eiu-serif-code`, `eiu-serif-date` hoặc `eiu-serif-text` vào phần Crimson Text tương ứng. Các hệ số dùng chung nằm trong `src/app/globals.css`.

Khi nghiệm thu, so MSSV, mã đơn vị và ngày ban hành với nhãn bên cạnh ở cỡ thực. Kiểm tra mã dài trên điện thoại, chiều cao hàng trong bảng và dấu tiếng Việt. Giữ nguyên cỡ chữ riêng của tiêu đề nghệ thuật, chân trang và các số trang trí.

---

## 4. Quy Chuẩn Hình Học & Khung Lưới (Geometry & Layout Grids)

1. **Quy tắc Bo góc (Sharp & Architectural):**
   - **Thẻ nội dung (Card), Khung ảnh bìa, Dropdown Panel `#144069`, Bảng dữ liệu, Accordion, Menu dọc:** **`0px` (`rounded-none`)** hoặc **`2px` (`rounded-xs`)**. Tuyệt đối không bo góc tròn tùy tiện.
   - **Ô nhập liệu Form (`input`, `select`, `textarea`) & Nút tác nghiệp trong bảng:** **`3px – 4px` (`rounded`)**.
   - **Nút chuyển Tab, Nút Lọc Tiêu chuẩn (Filter Pills), Nút Đọc ngay & Nút Điều hướng Carousel:** **`9999px` (`rounded-full`)**.
2. **Khung Lưới theo Đặc thù Khu vực:**
   - **Khu vực Công khai `(public)`:** Khung chuẩn **`1140px` (`max-w-[1140px]`)** căn giữa; trang danh mục dùng lưới `3/9` (Menu dọc trái `#C10230` / `#EAE3D2` + Nội dung phải `9/12`); trang đọc bài/chi tiết dùng lưới `8/4` hoặc `7/5`.
   - **Cơ cấu tổ chức cấp trường** đặt sơ đồ bên trái và danh bạ theo nhánh bên phải từ 960 px. Bên dưới ngưỡng này, chọn nhánh đưa tiêu điểm tới danh bạ, có nút trở về sơ đồ. Đường nối rộng 1 px, kết thúc ở giữa cạnh trái của từng nút kể cả khi tên đơn vị xuống dòng. Dưới tên cán bộ chỉ ghi chức vụ tại nhánh đang xem. Các chức vụ kiêm nhiệm nằm trong hồ sơ chi tiết. Liên kết gọi điện và gửi thư tách khỏi nút mở hồ sơ. Trong danh sách, căn giữa khuôn mặt trong ảnh tròn. Đầu hồ sơ dùng khung dọc 3:4 bên trái, chia đều trên nền xanh navy và trắng. Bên phải, đặt họ tên trên nền xanh, số điện thoại và email trên nền trắng. Nếu thiếu ảnh hoặc tải lỗi, hiển thị chữ cái đầu. Phần Phân công và kiêm nhiệm dùng chữ đậm cho chức vụ và chữ nhỏ hơn cho tên tổ chức ngay bên dưới, không kèm mô tả nhiệm vụ.
   - **Danh bạ Chi hội** dùng một danh sách nhóm theo khóa mới nhất trước. Từ 960 px, bộ lọc khoa kèm ảnh Cụm trưởng ở cột trái. Trên màn hình nhỏ, chọn khoa ngay cạnh bộ lọc khóa hoặc bên dưới ô tìm kiếm. Mỗi dòng hiển thị mã, khoa, người phụ trách và số hội viên. Bấm vào dòng hoặc dùng Enter hay phím cách để mở danh sách Ban Chấp hành và liên hệ tại chỗ. Trang riêng đặt Ban Chấp hành và liên hệ trước phần Tập thể Sinh viên 5 tốt được thu gọn mặc định.
   - **Hồ sơ Hội viên và E-Office:** Sử dụng thanh đỉnh Command Header nền Navy `#02294E` kết hợp họa tiết `eiu-arch-pattern` và viền đáy vàng đồng `#A68556`, luôn hiển thị tên tài khoản hoặc đơn vị đang tác nghiệp trên cả desktop và điện thoại, kèm chân trang `#133F68` chữ `Crimson Text` `#DED1BE`. Cổng đăng nhập dùng bố cục 2 cột (trái `#02294E`, phải thẻ trắng góc vuông `0px` viền nóc `#A68556`). Không gian `/workspace` dùng sidebar trái nền trắng (mục đang chọn đỏ đô `#C10230`, hover kem `#EAE3D2`), bảng chuẩn `.eiu-table` tiêu đề `#133F68` và số liệu `Crimson Text`. Tổng quan E-Office đặt hàng đợi trước lịch sắp tới. Hồ sơ Hội viên (`/portal`) có năm mục Bài viết, Đơn vị, Hoạt động, Giấy chứng nhận và Sinh viên 5 tốt.
   - **Trang cá nhân** dùng ảnh bìa phong cảnh EIU, ảnh đại diện tròn viền trắng và tên viết tắt khi thiếu ảnh. Tên, giới thiệu và Chi hội đặt cạnh nút sửa và nút Cài đặt riêng tư có biểu tượng bánh răng. Chỉ trang cá nhân hiển thị ảnh bìa. Các mục còn lại dùng tiêu đề gọn. Dưới thanh điều hướng là hai cột 4/8, bên trái có thẻ Hội viên cùng chiều rộng với phần Giới thiệu, tiếp đến là đơn vị, chức vụ và thành tích, bên phải là việc cần làm, ô soạn và bài viết. Khối việc ưu tiên dùng nền navy và hành động vàng. Từ 760 px trở xuống, đổi sang một cột và thu gọn giới thiệu. Thanh điều hướng cuộn ngang tới mục đang chọn. Nút thao tác chính cao tối thiểu 44 px. Hiệu ứng chuyển tới bài viết tôn trọng cài đặt giảm chuyển động.
   - **Quyền xem bài viết** đặt trước ô nội dung. Danh sách thả xuống hiển thị Công khai với biểu tượng trái đất hoặc Riêng tư với biểu tượng ổ khóa. Tên lựa chọn luôn đi kèm biểu tượng, dấu kiểm đánh dấu giá trị hiện tại.
   - **Thẻ Hội viên** dùng Be Vietnam Pro, bo góc và vân nền theo sáu hạng. Hạng Diamond dùng nền xanh lam chuyển sắc cyan, vân cong và các mặt cắt. Quầng sáng trắng theo chuột và sao bốn cánh đổi vị trí nằm phía sau chữ và QR. Tắt hiệu ứng khi trình duyệt yêu cầu giảm chuyển động. Mặt thẻ có nhận diện Hội, hạng, tên, Chi hội, số thẻ và QR. Dưới Chi hội hiển thị hai dòng chữ nhỏ “Hội Sinh viên Việt Nam trường Đại học Quốc tế Miền Đông” và “Hội Sinh viên Việt Nam TP. Hồ Chí Minh” trên cả hồ sơ và trang tra cứu. Nút HSVPoint bên dưới mở lộ trình và lịch sử điểm. Trang tra cứu QR chỉ hiển thị thẻ. Ngôi sao cạnh tên sự kiện bật hoặc tắt lưu độc lập với đăng ký.
   - **Tác nghiệp trên điện thoại:** E-Office đưa biểu mẫu đăng nhập lên trước phần giới thiệu và thu menu chuyên môn sau khi chọn mục. Bảng tài sản cuộn trong khung riêng để giữ cột thao tác đọc được. Nút mở lịch hẹn và nút thêm lịch tại ô ngày hoặc khung giờ là hai điều khiển riêng, cao tối thiểu 44 px trên điện thoại. Tổng quan đặt hàng đợi trước lịch, dùng thanh chỉ số gọn và bộ lọc một hàng. Nhóm trống trong Phê duyệt và Gửi yêu cầu thu vào mục mở rộng trên điện thoại. Lịch công tác mở ở Lịch trình lần đầu trên điện thoại và ghi nhớ chế độ đã chọn.
   - **Đăng nhập và đăng ký:** Trang đăng nhập chung có hai lựa chọn Hồ sơ Hội viên và E-Office trên đầu biểu mẫu. Trang đăng ký dùng cùng khung nhận diện. Khi chưa đăng nhập, thanh đầu Cổng thông tin hiển thị Đăng ký và Đăng nhập với biểu tượng và vạch dọc phân cách. Khi có phiên Hội viên, thanh này hiển thị liên kết “Hội viên: {Họ và tên}” về Trang cá nhân. Đăng ký hiển thị Chi hội tự xác định sau khi chọn khoa và khóa. Chân trang E-Office và Hồ sơ Hội viên căn giữa dòng ghi công trên trang đăng nhập và các màn hình bên trong.
   - **Trình biên soạn E-Office.** Đặt Xem trước cạnh nút lưu. Hiển thị lỗi tệp cạnh bộ chọn ảnh, nhãn khôi phục trong trình biên soạn và kết quả lưu kèm liên kết trong danh sách. Nhãn công bố dùng cùng cách gọi trên thẻ và chi tiết.
   - **Bảng xử lý E-Office.** Mỗi thẻ đầu việc hoặc phiếu là một nút mở chi tiết. Thao tác theo trạng thái, nội dung dài và đính kèm nhiều tệp nằm trong hộp thoại. Bảng duyệt tài sản và phòng dùng cùng ba cột, mỗi thẻ ghi đơn vị yêu cầu. Chi tiết phiếu dùng lưới nhãn và giá trị giống sổ văn bản. Các thao tác trong hộp thoại cùng một hàng. Trên màn hình hẹp, nhãn có thể xuống dòng trong nút và chỉ cuộn ngang khi nhóm nút vẫn thiếu chỗ. Nút duyệt và tiếp nhận dùng nền navy đậm chữ trắng. Nút yêu cầu hoặc trả bổ sung dùng nền trắng, viền và chữ vàng đồng EIU. Nút từ chối hoặc hủy dùng nền trắng, viền và chữ đỏ, với đường phân cách dọc trước nhóm thao tác này.
   - **Sổ văn bản E-Office.** Căn giữa cột Số ký hiệu và Loại văn bản. Cột Chi tiết dùng biểu tượng mắt kèm nhãn. Trạng thái trên bảng thể hiện phạm vi, còn bước nghiệp vụ hiển thị trong chi tiết.
   - **Biểu mẫu E-Office:** Dấu `*` đặt cạnh nhãn trường hoặc nhóm bắt buộc. Khi gửi dữ liệu sai, ô hoặc nhóm có viền đỏ và lời hướng dẫn sửa tại chỗ. Nêu rõ điều kiện với các trường chỉ bắt buộc khi gửi duyệt. Màn biên soạn cuộc thi liên kết danh sách lỗi tới từng câu và mục cần sửa.
   - **Hộp thoại E-Office:** Khi mở, tiêu điểm vào hộp thoại và di chuyển giữa các điều khiển bên trong. Khi đóng, trả tiêu điểm về nút mở hoặc tới kết quả xử lý nếu bản ghi đã chuyển bước. Nếu biểu mẫu có thay đổi chưa lưu, xác nhận thoát hoặc tiếp tục điền. Việc hủy chọn tệp giữ nguyên hộp thoại.
   - **Thanh Điều hướng (Navbar):** Khung rộng **`1200px – 1240px`** đảm bảo đủ không gian cho 6 đề mục cấp 1 trên màn hình desktop.

---

## 5. Quy Chuẩn Các Phân Vùng Giao Diện Then Chốt (Key UI Patterns)

### 5.1. Phân Vùng 1: Banner Hero Học Thuật
- Khối đa giác đỏ đô `#C10230`/95 cắt xiên $91^\circ$ ở cột trái (7/12) với hiệu ứng xuất hiện gia tốc `cubic-bezier(0.16, 1, 0.3, 1)` trong 700ms.
- Khối Biểu trưng kép cột phải (5/12): Logo EIU + Logo Đại hội II trên nền trắng có viền vàng đồng `#A68556` và chân đế navy chứa slogan: *“Trí sáng - Đồng tâm - Vươn tầm - Cất cánh”*.

### 5.2. Phân Vùng 2: Bento Showcase (Khám phá HSV EIU)
- Lưới 4 cột: Thẻ đôi 2/4 cột (Giới thiệu Hội Sinh viên) + 6 Thẻ đơn 1/4 cột (Sinh viên 5 tốt, Đại hội II, Đội ngũ cán bộ, Chi hội, CLB – Đội – Nhóm, Tin tức nổi bật).
- Mỗi thẻ gồm Header đồ họa kiến trúc `h-36` + Icon có micro-motion + Chevron trượt + Mô tả 3 dòng (`line-clamp-3`) + Nút liên kết chân thẻ.

### 5.3. Phân Vùng 3: Tin Tức Sinh Viên (`/` Bento Magazine & `/tin-tuc` Carousel + Lưới 3x3)
- **Trên Trang chủ (`/` — Bento Magazine Editorial):**
  - Cột trái (6/12): Bài viết tiêu điểm 01 cao `min-h-[460px]`, số outline `01`, nhãn vàng `#FCB900` `TIÊU ĐIỂM`, tiêu đề lớn `Crimson Text`, nút pill bo tròn `Đọc ngay`.
  - Cột phải (6/12): Bài 02 nền xanh `#144069` nhãn cyan `#00BCFF` + Danh sách bài 03–06 có số nét xanh, tiêu đề 2 dòng và ảnh đại diện có fallback.
- **Trên Trang Tin tức (`/tin-tuc` — Carousel 3 tin mới nhất + Lưới 3x3 tối đa 9 tin/trang):**
  - **Banner Tiêu điểm Ngang:** Ảnh nền cross-fade (`5000ms`), dùng **Feathered Scrim Gradient 8-stop `#02294E` (0% → 52%)** trên desktop và gradient dọc trên mobile (tuyệt đối không dùng vệt cắt `w-1/3`), đáy có thanh điều hướng kính mờ `01 / 03`, thanh countdown `eiu-progress-active`, nút tròn `<` `>`.
  - **Thẻ Tin tức Lưới 3x3:** Header `h-44` ảnh thật phủ gradient dọc `#02294E` + `eiu-arch-pattern opacity-25`, tag chuyên mục `11.5px` (`#FCB900` cho SV5T, `#00BCFF` cho tin khác), logo HSV góc phải, cố định chiều cao thân thẻ (`min-h-[44px]` tiêu đề, `min-h-[63px]` tóm tắt) và phân trang căn giữa (`Trước`, số trang active `#C10230`, `Sau`) kèm cuộn mượt về `gridTopRef`.

### 5.4. Phân Vùng 4: Sự Kiện Phong Trào & Bộ Lọc Đa Tiêu Chí (`/` & `/su-kien`)
- **Pills lọc tiêu chuẩn SV5T:** Các nút pill `rounded-full min-h-[38px]` đếm số lượng thời gian thực (`ALL`, `Học tập tốt`, `Đạo đức tốt`, `Thể lực tốt`, `Tình nguyện tốt`, `Hội nhập tốt`) kèm hiệu ứng Filter Continuity (`180ms`).
- **Tương tác Mở Đăng ký Toàn diện:** Bấm vào **Header Banner (`h-36`)**, **Tiêu đề `<h3>`**, hoặc **Nút chân thẻ** đều mở luồng đăng ký (`/su-kien?event=...` tại Trang chủ hoặc `openEventModal(ev)` tại `/su-kien`).
- **Quy chuẩn Trang `/su-kien` (Tối đa 12 sự kiện/trang):**
  - Hero SubpageBanner: `LỊCH SỰ KIỆN VÀ HOẠT ĐỘNG` — `Tổng hợp tất cả các sự kiện sinh viên dành cho Sinh viên trường Đại học Quốc tế Miền Đông.` (Bỏ khối Quy trình 05 Bước, nhãn `Duyệt >= 3 ngày`, tag `Sự kiện Xanh SDGs` và đơn vị tổ chức trên thẻ).
  - Bộ lọc chuyên sâu: Tìm kiếm + Nút lọc nhanh `Đang mở đăng ký` + 5 select (`Trạng thái 07 Tag`, `Ngày TN 0–1 / 1.5–2 / >2`, `ĐRL Có/Không`, `Thời gian Sáng/Chiều/Tối/Nhiều ngày`, `Địa điểm EIU/HCM/Khác`).
  - **07 Tag Trạng thái & Tags Header thu nhỏ 75%:** Tag trái `8.5px` (`Chưa mở đăng ký`, `Đang mở đăng ký`, `Còn 5 ngày`, `Còn 2 ngày`, `Đã đóng đăng ký`, `Đang diễn ra`, `Đã kết thúc`); 3 box phải `9px font-eiu-serif` (`Tiêu chuẩn`, `+X.X Ngày TN`, **`+1 ĐRL`** cố định cho mọi sự kiện có ĐRL).
  - **Thân thẻ & Chân thẻ:** Địa điểm (`MapPin`), Thời gian (`Clock`), tiến độ và hạn đăng ký dùng đồng nhất **`font-sans font-normal`**; nút CTA hiển thị `ĐĂNG KÝ NGAY` (mở đơn) / `NHẬN GCN` (`Đã kết thúc`); phân trang căn giữa 12 sự kiện/trang đồng bộ `/tin-tuc`.

### 5.5. Phân Vùng 5: Gương Sáng Sinh Viên 5 Tốt (Infinite Seamless Carousel)
- Nền xanh sâu `#02294E` với ánh sáng vàng `radial-gradient` và họa tiết kiến trúc `eiu-arch-pattern`.
- Tiêu đề Section kết hợp: "Gương sáng" (Montserrat) + "Sinh viên 5 tốt" (`Crimson Text` in nghiêng, in đậm, màu vàng `#FCB900`, cỡ 1.18em).
- Bộ 3 nút điều khiển tròn 44px: Tạm dừng / Tiếp tục, Xem trước, Xem tiếp theo.
- Thẻ chân dung sinh viên thật (270px – 285px $\times$ 360px – 380px) phủ gradient bảo vệ chữ, có phù hiệu monogram dự phòng (Initials + Star) khi ảnh gặp sự cố mạng.
- Kéo chuột thực tế với Pointer Events API, tự động quay vòng 2 chiều, tạm dừng khi tab trình duyệt bị ẩn và hỗ trợ phím mũi tên bàn phím.
- Thanh tiến độ vàng đáy đếm số thứ tự hiện hành (`01 / 11`).

### 5.6. Thanh Điều Hướng (Public Navbar) & Chân Trang (Public Footer)
- **Navbar:** Cố định `78px` (`h-[78px]`), cụm logo kép `EIU | HỘI SINH VIÊN`, 6 đề mục chính (Trang chủ, Tin tức, Sự kiện, Văn bản, Giới thiệu, Tra cứu GCN), Dropdown Panel vuông `0px` nền `#144069` có viền nóc vàng đồng và hỗ trợ phím `Escape`.
- Sáu mục chính giữ khoảng cách bằng nhau, tính từ cuối nhãn hoặc biểu tượng mở menu con đến nhãn kế tiếp. Trên điện thoại, từng hàng có cùng chiều cao và nút mở menu con nằm tách khỏi liên kết.
- **Footer:** Nền `#133F68`, viền nóc vàng đồng `border-t-4 border-[#A68556]`, font `Crimson Text` màu `#DED1BE`, 4 cột liên kết (Nổi bật, Hội viên – Sinh viên, Cán bộ Hội, Kết nối với HSV), form đăng ký nhận tin tức, và dòng tác quyền bắt buộc:
  ```
  © 2026 - Phát triển bởi nhóm sinh viên Trương Châu Phước Lộc, Bùi Nhật Linh, Vũ Đức Tùng dưới sự hướng dẫn của Thầy Nguyễn Xuân Cường
  ```

---

### 5.7. Lịch tuần và trạng thái lưu

- Lịch tuần dùng trục thời gian 24 giờ, cố định tiêu đề ngày và cột giờ khi cuộn. Chọn giờ để thêm lịch, chọn khối lịch để xem chi tiết. Khối được đặt theo phút bắt đầu và thời lượng. Lịch có giờ trùng nhau chia cột. Lịch cả ngày nằm ở hàng riêng. Trên điện thoại, chỉ vùng lịch cuộn ngang.
- Màn hình không đọc được dữ liệu báo rõ việc dừng ghi, cho thử lại và tải bản dữ liệu nếu đọc được nội dung thô. Màn hình dọn tệp hiển thị số lượng và dung lượng trước khi xác nhận.
- Bài thi ghi rõ chế độ mô phỏng và hệ quả khi đóng trang. Khi chờ nộp, khóa đáp án và cho thử lại. Xem lại hiển thị kết quả lượt gần nhất và điểm cao nhất tách riêng. Nút Thêm vào Sổ tay mở bộ chọn tiêu chuẩn trước bước xác nhận.

## 6. Quy Chuẩn Kỹ Thuật & Khả Năng Chống Chịu Lỗi (Hardening & Quality Floor)

1. **Khả năng tiếp cận (Accessibility - WCAG 2.1 AA):**
   - Độ tương phản chữ thường $\ge 4.5:1$, tiêu đề lớn $\ge 3:1$.
   - Mọi nút bấm, tab và mục chọn trên mobile phải đạt vùng chạm tối thiểu **$44\text{px} \times 44\text{px}$** (hoặc `min-h-[44px]`).
   - Có đầy đủ các thuộc tính ngữ nghĩa ARIA (`role="region"`, `aria-roledescription="carousel"`, `role="tablist"`, `aria-selected`, `aria-expanded`).
2. **Chống chịu lỗi dữ liệu, Hình ảnh & Mạng (Defensive Engineering):**
   - Không gọi `.split()` hoặc `.getHours()` trực tiếp trên ngày tháng mà không qua hàm bọc an toàn (`formatDateDot`, `formatEventTimeRange`).
   - Khống chế phép chia tỷ lệ phần trăm: `fillPct = Math.min(100, Math.max(0, Math.round((registered / (maxParticipants || 1)) * 100)))`.
   - Khi dùng `next/image` với URL ảnh ngoài (`imageUrl`), bắt buộc khai báo hostname trong `images.remotePatterns` của `next.config.ts` (như `images.unsplash.com`, `plus.unsplash.com`), đồng thời gắn sự kiện `onError` dự phòng về ảnh/monogram.
   - Thêm `break-words`, `min-w-0` và `truncate` cho toàn bộ văn bản để không làm vỡ khung giao diện trên các thiết bị màn hình hẹp (280px - 320px).
3. **Tuân thủ Chuyển động (Motion Budget):**
   - Chỉ tạo chuyển động trên `transform`, `opacity`, `filter` (sử dụng các class `.eiu-fade-slide-in`, `.eiu-card-entrance`, `.eiu-progress-active` trong `src/app/globals.css`).
   - Với các tương tác trong [quy chuẩn chuyển động, mục 6](../DESIGN.md), dùng biến `--hsv-motion-out`, `--hsv-motion-in-out` và `--hsv-motion-reduced` trong `src/app/globals.css`. Chỉ chuyển đổi `transform` và `opacity` khi dùng chuột hoặc cảm ứng. Bàn phím và liên kết mở trực tiếp hiển thị ngay trạng thái cuối.
   - Trong E-Office, áp dụng thời lượng ở [mục 6 của DESIGN.md](../DESIGN.md) cho trường phản hồi, kết quả lưu, nhãn khối, câu hỏi mới, trạng thái xuất Excel và tên tệp. Khi mở lại bản ghi, khôi phục bản thảo, hủy chọn tệp hoặc đồng bộ từ thẻ khác, giữ nội dung tĩnh.
   - Hiệu ứng xác nhận gắn với kết quả ghi của lần thao tác hiện tại. Giữ nút thao tác sử dụng được khi thông báo thay đổi, trả tiêu điểm sau khi đóng hộp thoại và luôn hiển thị kết quả nếu trình duyệt bỏ qua hiệu ứng.
   - Bắt buộc bổ sung `motion-reduce:*` và quy tắc `@media (prefers-reduced-motion: reduce)` cho mọi chuyển động để tôn trọng người dùng bật chế độ giảm chuyển động trong hệ điều hành.
