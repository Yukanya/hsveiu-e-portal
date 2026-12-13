# Kế hoạch chuyển động cho HSV EIU Portal

Ngày 14/12/2026 · Nhánh `main` · Mốc `fa806c2` · **0/7 đã triển khai**

Ưu tiên đầu tiên là **phản hồi sau khi điểm danh**. Một sinh viên đứng tại sự kiện cần biết lượt vừa rồi có được ghi nhận và nhận bao nhiêu HSVPoint. Dấu xác nhận chỉ xuất hiện sau khi ghi thành công. Mã đã quét, hồ sơ cũ và lượt ghi ở tab khác không kích hoạt lại hiệu ứng.

## Thứ tự đề xuất

| Đợt | Kế hoạch | Mức độ | Thời lượng | Phối hợp | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| 1 | [001 · Xác nhận điểm danh và số HSVPoint vừa nhận](./001-qr-checkin.md) | MEDIUM | 220ms | Có thể làm đầu tiên | TODO |
| 1 | [002 · Đưa thông báo đăng ký vào và ra từ cùng một cạnh](./002-event-toast.md) | MEDIUM | 220ms vào, 160ms ra | Độc lập, dùng chung trang với 004 | TODO |
| 1 | [003 · Làm rõ kết quả phê duyệt trên bảng E-Office](./003-approval-feedback.md) | MEDIUM | 140ms | Độc lập | TODO |
| 2 | [004 · Thống nhất cách mở phiếu sự kiện, văn bản và hồ sơ cán bộ](./004-public-dialogs.md) | MEDIUM | 220ms mở, 200ms đóng | Nên làm sau 002 | TODO |
| 2 | [005 · Phản hồi khi nhấn ngôi sao lưu sự kiện](./005-save-event-star.md) | LOW | 100ms nhấn, 160ms nhả | Nên làm sau 004 để thử sao trong hộp thoại | TODO |
| 2 | [006 · Mở bảng lọc Cơ sở Hội từ đúng nút kích hoạt](./006-organization-filters.md) | MEDIUM | 150ms mở, 125ms đóng | Độc lập | TODO |
| 3 | [007 · Chỉ rõ trạng thái mở của Giới thiệu và Sổ tay](./007-profile-disclosures.md) | LOW | 180ms xoay, 160ms hiện | Dùng chung CSS với 001 và 005 | TODO |

- **Đợt 1** xác nhận kết quả điểm danh, đăng ký và duyệt hồ sơ. Trước khi sang đợt 2, kiểm tra đủ bốn trường hợp thành công, thất bại, hủy và thao tác liên tiếp.
- **Đợt 2** thống nhất cách mở hộp thoại, phản hồi nút lưu và vị trí bảng lọc. Thử một lượt từ trang chủ đến sự kiện, lưu rồi đăng ký, đóng hộp thoại và mở lại trong Hồ sơ Hội viên.
- **Đợt 3** hoàn thiện hai thao tác mở rộng thông tin. Thử trên điện thoại với nội dung ngắn và nhiều minh chứng.

Mức độ phản ánh tác động của hiện trạng. Thứ tự còn tính tới số người sử dụng, độ phức tạp và các tệp dùng chung. Tần suất là ước tính theo luồng thao tác. Không có phụ thuộc bắt buộc giữa các số.

## Điều phối thay đổi

1. Mỗi tệp là một đặc tả độc lập. Bắt đầu bằng cách đối chiếu đoạn mã với cây làm việc hiện tại. Mốc Git chưa bao gồm hết các thay đổi và tệp mới. Nếu giao kế hoạch sang môi trường khác, cần chuyển đủ các tệp liên quan cùng phiên bản. Số dòng có thể thay đổi khi áp dụng lần lượt.
2. Kế hoạch đầu tiên đưa biến dùng chung vào `src/app/globals.css` một lần. Dùng `--hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1)` và `--hsv-motion-reduced: 120ms`. Riêng 007 thêm `--hsv-motion-in-out: cubic-bezier(0.77, 0, 0.175, 1)`. Giữ các đường cong và lớp đã có cho banner, thẻ Hội viên và hộp thoại nội bộ.
3. Tránh để hai thay đổi ghi đè nhau ở `src/app/(public)/su-kien/page.tsx` (002, 004), `src/components/operations/member.module.css` (001, 005, 007), `src/components/operations/operations.module.css` (003, 006) và tệp CSS toàn cục. Đối chiếu từng vùng CSS theo tên lớp.
4. Sau mỗi kế hoạch, chạy các lệnh trong phần Verification của tệp đó. Thử trên máy tính 1440 px, điện thoại 375–390 px, bàn phím và chế độ giảm chuyển động. Dùng dữ liệu mẫu, không xử lý hồ sơ thật. Chỉ đánh dấu DONE ở cả kế hoạch lẫn bảng khi kiểm tra chức năng và chuyển động đều đạt.

## Các thông số được tinh chỉnh khi lập kế hoạch

| Thành phần | Đề xuất ban đầu | Mục tiêu trong kế hoạch | Lý do |
| --- | --- | --- | --- |
| Dấu xác nhận 001 | 0.88 | 0.90 | Giữ dấu tích dễ nhận ra từ khung đầu |
| Sao lưu sự kiện 005 | 0.95 | 0.97 | Hạn chế co nhỏ biểu tượng 20 px, giữ vùng chạm 44 px |
| Bảng lọc 006 | 0.98 | 0.97 | Làm rõ hướng mở từ nút, giữ bảng trong ngưỡng thu phóng của hướng dẫn |

## Giới hạn chung

- Chỉ nội suy `transform` và `opacity`. Không cài thêm thư viện. Chức năng chính hoạt động ngay cả khi trình duyệt bỏ qua hiệu ứng.
- Kích hoạt bằng bàn phím, phím Escape và chuyển focus có hiệu lực ngay. Với chế độ giảm chuyển động, bỏ trượt, xoay và thu phóng. Chỉ giữ phản hồi độ mờ nhẹ 120ms với thao tác chuột hoặc chạm.
- Giữ nguyên bộ đếm thi, cách chấm và cộng điểm, phân quyền, dữ liệu cá nhân, điều hướng chính, bảng dữ liệu, carousel vinh danh và xác nhận xóa.
- Các đoạn CSS là mục tiêu đề xuất. Các lệnh kiểm thử và kiểm tra cảm nhận dành cho lúc triển khai. Chưa có thay đổi nào được áp dụng vào ứng dụng.
