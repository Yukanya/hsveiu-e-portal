---
target: whole E-Office
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/Users/yuka/Documents/HỘI SINH VIÊN EIU KHÓA II, 26 - 28/HỘI SINH VIÊN_26–27/CỔNG THÔNG TIN ĐIỆN TỬ HSV TRƯỜNG/src/app/(workspace)/workspace/page.tsx"
target_fingerprint: "sha256:dfa5c68ffd874a31ce1e2da783dffa3af8cddebeeb9eea977d62d45d123fb784"
target_path: /Users/yuka/Documents/HỘI SINH VIÊN EIU KHÓA II, 26 - 28/HỘI SINH VIÊN_26–27/CỔNG THÔNG TIN ĐIỆN TỬ HSV TRƯỜNG/src/app/(workspace)/workspace/page.tsx
timestamp: 2026-12-06T21-55-59Z
slug: src-app-workspace-workspace-page-tsx
closed: true
---
# Critique toàn bộ E-Office HSV EIU

Hai đánh giá độc lập gồm thiết kế và trải nghiệm (design_review), cùng đối chiếu trình duyệt và detector (detector). Kiểm tra trực tiếp 22 màn hình và biến thể vai trò E-Office ở 390 và 1440 px, đối chiếu thêm Trang chủ và Sự kiện công khai. Các thao tác thử dùng dữ liệu mẫu trong phiên riêng của Chrome.

## Nhận định

E-Office có nhận diện riêng của HSV EIU. Nền navy có họa tiết, cặp logo, viền vàng đồng, khung vuông và màu đỏ đô của mục đang chọn nối liền trải nghiệm với cổng công khai. Ba bộ chữ có vai trò rõ: Montserrat cho điều hướng và tiêu đề, Be Vietnam Pro cho thao tác và nội dung, Crimson Text cho mã, ngày và số liệu. Điểm nghẽn là độ chắc chắn trong mỗi bước xử lý. Mỗi màn hình nên chỉ rõ việc cần làm, trạng thái hiện tại và kết quả vừa ghi nhận.

Điểm đáng giữ: trang đăng nhập vừa rút gọn có đường dẫn Hội viên rõ, menu desktop tổ chức theo vai trò, và chi tiết phê duyệt có nội dung xem trước cùng nhật ký. Mỗi đường dẫn hoặc thao tác có hệ quả lớn cần tạo cảm giác chắc chắn như chính phần nhận diện đầu trang.

## Điểm Nielsen

| Tiêu chí | Điểm | Ghi nhận |
|---|---:|---|
| Hiển thị trạng thái | 3/4 | Có nhãn và nhật ký. Kết quả lưu và trạng thái công bố còn có chỗ lệch. |
| Ngôn ngữ nghiệp vụ | 2/4 | “Deadline”, “Module” và “Lead Quote” lẫn vào luồng tiếng Việt. |
| Kiểm soát và quay lại | 2/4 | Một lần xóa tác động ngay. Tải lại có thể mất nội dung chưa lưu. |
| Nhất quán | 2/4 | Cùng một cuộc thi mang hai nhãn trạng thái ở hai vị trí. |
| Ngăn sai sót | 2/4 | Có chốt duyệt. Nút xóa và trường tải ảnh còn thiếu phản hồi phòng lỗi. |
| Dễ nhận biết | 3/4 | Điều hướng rõ vai trò. Một số liên kết vẫn buộc người dùng tự tìm lại bản ghi. |
| Hiệu quả thao tác | 2/4 | Có phân trang và bộ lọc. Bảng và lịch trên điện thoại tạo thêm thao tác. |
| Thẩm mỹ và tiết chế | 3/4 | Nhận diện rõ. Tiêu đề lặp, panel rỗng và mô tả bố cục chiếm chỗ. |
| Khôi phục khi lỗi | 2/4 | Có lỗi biểu mẫu. Ảnh quá dung lượng và bản chưa lưu là hai điểm yếu. |
| Hỗ trợ tại chỗ | 2/4 | Có gợi ý cơ bản. Chưa luôn giải thích bước tiếp hoặc lý do bị chặn. |
| **Tổng** | **23/40** | **Cần tinh chỉnh đáng kể trong luồng tác nghiệp.** |

## Ưu tiên

1. **P1 · Xóa nội dung đã công bố quá dễ.** Bấm Xóa trên một tin mẫu đã công bố loại tin khỏi danh mục ngay và chỉ hiện “Đã xóa bài viết”. Không có bước xác nhận hoặc hoàn tác. Sự kiện và cuộc thi dùng cùng kiểu thao tác qua đối chiếu mã. Đưa Xóa vào nhóm thao tác phụ và hiển thị xác nhận ghi tên bản ghi, phạm vi ảnh hưởng và lựa chọn hủy. Chốt quy tắc gỡ công bố, lưu lịch sử và khôi phục với chủ dự án. Gợi ý /impeccable harden. `src/components/operations/workspace-news.tsx:49`, `workspace-events.tsx:58`, `workspace-contests.tsx:49`.
2. **P1 · Liên kết và trạng thái đứt mạch xử lý.** Văn phòng bấm “Mượn loa di động” ở Tổng quan được đưa tới “Việc của tôi”, phải tự tìm lại phiếu. Chi hội bấm thông báo “Tập huấn cán bộ Hội” gặp “Chưa có quyền truy cập” dù thông báo đã chuyển sang đã đọc. “Tìm hiểu công tác Hội” hiện “Đã duyệt” trong cột Kết quả và “Đã công bố” trong chi tiết. Điều hướng thẳng tới bản ghi người dùng có quyền xử lý hoặc trang công khai đúng đích, phân biệt rõ “Chờ công bố” và “Đã công bố”, đặt lại “Xác nhận” thành “Ẩn kết quả” khi thao tác chỉ ẩn thẻ. Giải thích phạm vi KPI “Việc chưa xử lý”, vốn có thể khác số mục hàng đợi. Gợi ý /impeccable harden và /impeccable clarify. `src/components/operations/workspace.tsx:245`, `src/lib/operations/workflows.ts:725`, `workspace-contests.tsx:229`.
3. **P1 · Biên soạn thiếu bảo vệ công sức đã nhập.** Tải lại trang làm mất tiêu đề thử chưa lưu, không hiện cảnh báo. Ảnh thử 1,1 MB không được gắn và không hiện lỗi có nội dung. Lưu chủ động vẫn tạo bản thảo, nhưng kết quả lưu biến mất khi trở về danh sách. Thêm trạng thái chưa lưu, lưu nháp có thể tìm lại hoặc cảnh báo khi rời, lỗi ngay tại ô ảnh và phản hồi lưu kèm liên kết mở đúng bản. Trên điện thoại, cho phép mở xem trước gần nút lưu vì vùng xem trước của bản tin đang bắt đầu khoảng 1.544 px tính từ đầu trang ở khung cao 844 px. Gợi ý /impeccable harden và /impeccable adapt. `src/components/operations/workspace-editor.tsx:283`, `:562`, `:724`.
4. **P2 · Màn hình hẹp dành quá nhiều chỗ cho cấu trúc.** Tổng quan Chủ tịch ở 390 px mới gặp việc đầu tiên khoảng y=727. Bản Tháng mở mặc định và rộng 784 px trong vùng 358 px. Các nhóm ngoài phân công hoặc không có yêu cầu vẫn chiếm từng panel trong Phê duyệt và Gửi yêu cầu. Nhóm trường chọn đơn vị nhận trình bày tới tám lựa chọn ngang cấp ở tài khoản lãnh đạo. Trên mobile, ưu tiên việc sắp hạn và nhóm đang có bản ghi, thu gọn nhóm trống và cho mở Lịch trình ngay; theo nhu cầu có thể vẫn vào Tháng hoặc Tuần. Nhóm nơi nhận theo Thường trực, chuyên môn và cơ sở. Gợi ý /impeccable adapt và /impeccable layout.
5. **P2 · Chuẩn hóa câu chữ và cấp chữ ở thành phần dùng chung.** Gỡ tiêu đề lặp ở Thông báo và Phân quyền, bỏ đoạn hướng dẫn chỉ mô tả “lưới 3×4” khỏi trang biên tập. Nâng cỡ chữ của nhóm điều hướng desktop (10,72 px) và dùng màu chữ phụ đủ tương phản cho ví dụ tìm cơ sở (đo được 3,41:1). Giữ hướng chữ và màu từ hệ thiết kế HSV EIU. Gợi ý /impeccable clarify, /impeccable typeset và /impeccable polish. `src/components/operations/operations.module.css:1672`, `workspace-organization.tsx:412`.

## Câu chữ đề xuất

| Đang hiển thị | Đề xuất |
|---|---|
| Deadline / Thêm sự kiện (Lịch công tác) | Hạn xử lý / Thêm lịch |
| Biên soạn dạng Module / Trình soạn thảo nâng cao (WYSIWYG) | Soạn theo khối / Soạn thảo nâng cao |
| Trích dẫn nổi bật (Lead Quote) / Nhập tiêu đề chuẩn chỉnh, súc tích… | Trích dẫn nổi bật / Nhập tiêu đề |
| Số kí hiệu / File đính kèm | Số ký hiệu / Tệp đính kèm |
| Điểm danh & GCN / Số Ngày tình nguyện | Điểm danh và GCN / Số ngày tình nguyện |
| 15p / +0 Ngày TN | 15 phút / Ẩn nhãn ngày tình nguyện khi bằng 0 |

## Tình huống sử dụng

- **Văn phòng làm việc liên tục:** hồ sơ có tên rồi nhưng phải dò lại phiếu khi đi từ Tổng quan. Nút và kết quả trạng thái cần chỉ cùng một bản ghi.
- **Cán bộ Chi hội dùng điện thoại:** các cột trống và lịch theo lưới đẩy tác vụ cần làm xuống. Một danh sách ưu tiên theo hạn và ghi nhớ lựa chọn chế độ giảm số thao tác.
- **Người dùng bàn phím hoặc trình đọc màn hình:** tiêu điểm hộp thoại hiện có là nền tốt. “Xác nhận” trong cột Kết quả cần cho biết đang ẩn thẻ. Lỗi tải ảnh phải được thông báo gần điều khiển.

Ở bước duyệt, xem trước và nhật ký tạo an tâm. Sau các thao tác lưu, rời trình soạn hoặc xóa, người dùng hiện phải tự đoán kết quả hoặc khả năng quay lại. Số lựa chọn cao ở kho văn bản (10 loại lọc), chọn đơn vị nhận (8 lựa chọn) và điều hướng khiến việc tìm tác vụ đầu tiên trên điện thoại khó hơn. Cắt bớt nhãn lặp và thu gọn phần rỗng sẽ giảm tải mà vẫn giữ chức năng và phân quyền.

## Bằng chứng detector

Quét 13 tệp TSX không báo lỗi tĩnh. Năm màn hình dựng trên Chrome có 11 lượt cảnh báo hoặc khuyến nghị, gồm sáu lượt về chữ nhỏ, một về tương phản placeholder và bốn nhận xét về độ phổ biến Montserrat. Montserrat là phông được quy định trong hệ thống thiết kế. Overlay được kiểm chứng trong Chrome headless. Không cấp kết luận WCAG tổng thể từ lượng mẫu này.

## Hướng hoàn thiện

Ưu tiên thống nhất nút chính, nhãn trạng thái và phản hồi kết quả. Tận dụng khung vuông, nền navy, chữ và nhịp bảng hiện có. Hai quyết định cho đợt sau gồm thứ tự ưu tiên giữa an toàn luồng, mobile và câu chữ, cùng phạm vi từ ba mục P1 đến cả năm nhóm.
