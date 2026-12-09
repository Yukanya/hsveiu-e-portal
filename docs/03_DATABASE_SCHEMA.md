# Mô hình dữ liệu HSV EIU Portal

## 1. Bản mẫu hiện tại

Bản mẫu chạy trên dữ liệu giả lập của trình duyệt. Mô hình TypeScript nằm ở src/lib/operations/model.ts. Phiên Hội viên và E-Office dùng hai khóa riêng trong sessionStorage. Trạng thái dùng chung giữa các màn hình nằm ở localStorage với khóa hsv-eiu-review-data-v1. Cổng công khai lấy nội dung đã công bố và chứng nhận mẫu đã ghi nhận ban hành. Các trang công khai tiếp tục đọc dữ liệu nội dung sẵn có.

E-Office lưu bản đang soạn riêng trong trình duyệt theo tài khoản, loại nội dung và định danh bản ghi. Bản đang soạn kèm phiên bản nội dung đang sửa. Gỡ công bố lưu cờ ẩn trong danh sách định danh hiện có và thêm nhật ký công bố riêng để giữ ngày công bố gốc. Việc gỡ không làm mất quan hệ đăng ký, lượt thi, GCN hoặc lịch sử.

Tệp chọn từ máy lưu dưới dạng Blob trong IndexedDB của bản mẫu. Bản ghi và bản đang soạn chỉ lưu mã tham chiếu. Tệp cũ dạng URL hoặc dữ liệu nhúng tiếp tục mở được. Mỗi tệp mới tối đa 100 MB và dùng chung dung lượng trình duyệt cấp cho trang.

## 2. Thực thể và phạm vi

| Thực thể | Dữ liệu và mối quan hệ |
|---|---|
| Hội viên | Định danh cá nhân, email EIU, tên, MSSV và liên hệ. Hồ sơ do hội viên quản lý. Tài khoản đăng ký trong bản mẫu lưu thêm khóa, khoa, muối ngẫu nhiên và giá trị dẫn xuất PBKDF2 của mật khẩu. |
| Đơn vị | Định danh và tên Chi hội, CLB, Đội hoặc Nhóm. Đơn vị có thể được lưu trữ cùng tài khoản, thành viên và hồ sơ liên quan. Tài khoản được cấp dựa trên định danh đơn vị hiện có. |
| Thành viên đơn vị | Cặp hội viên và đơn vị, vai trò hiện tại và căn cứ phê chuẩn nếu có. |
| Tài khoản E-Office | Tên đăng nhập duy nhất, tên hiển thị và phạm vi nghiệp vụ hoặc đơn vị. Tài khoản chức vụ cá nhân tách khỏi tài khoản email hội viên. |
| Phân quyền duyệt | Mỗi mảng có danh sách gồm tối đa hai chức vụ Phó Chủ tịch được giao. Chủ tịch có quyền trên cả bốn mảng. |
| Nội dung | Tin, sự kiện, cuộc thi, văn bản. Trạng thái, phạm vi công bố, tệp và lịch sử xử lý. Văn bản lưu cơ quan ban hành và cơ quan tham mưu ở hai trường riêng. Với dữ liệu cũ ghi tên ban chuyên môn ở ô ban hành, sổ văn bản dùng nhóm Ban Thư ký hoặc Ban Chấp hành đã lưu để xác định cơ quan ban hành. Trao đổi về đầu việc duyệt nội dung được lưu cùng bản ghi và tách khỏi phiên bản biên soạn. Sự kiện lưu ngày, khung giờ và căn cứ công nhận ngày tình nguyện nếu có. |
| Hồ sơ | Khen thưởng, SV5T cá nhân hoặc tập thể, đề nghị GCN. Liên kết hội viên, cơ sở hoặc sự kiện tương ứng. Ghi bước hiện tại, minh chứng, quyết định và lịch sử. |
| GCN đã cấp | Bản ghi tại thời điểm ban hành. Lưu định danh hội viên, mã GCN, số thứ tự, tên, MSSV, quyết định và số ngày tình nguyện đã công nhận. GCN mẫu đã cấp được bổ sung bản ghi theo mã đang tra cứu. |
| Yêu cầu | Tài khoản gửi, loại nghiệp vụ, phạm vi nhận, trạng thái, nội dung và lịch sử. Phiếu mượn kèm mã tài sản hoặc tên tài sản ngoài danh mục và khoảng ngày. Phiếu phòng lưu mã phòng, ngày giờ bắt đầu, kết thúc và số người dự kiến. Phiếu cũ có thể lưu ngày và buổi. Phiếu xin ý kiến lưu mảng, danh sách người có quyền lúc trình, người xử lý và trạng thái chờ Chủ tịch. Đề nghị hội viên kèm người và đơn vị. |
| Tài sản | Mã duy nhất, tên và số lượng nguyên không âm. Trạng thái đang mượn được tính từ các phiếu bàn giao và trả. |
| Lịch và việc | Tài khoản phụ trách, ngày hoặc giờ, hạn và trạng thái. Tổng quan kết hợp lịch và việc theo tài khoản. Đầu việc cá nhân có thể chưa có hạn. Đầu việc và mỗi lượt phản hồi lưu ghi chú cùng danh sách tệp. |
| Tham gia và điểm danh | Quan hệ hội viên với sự kiện có trạng thái đã đăng ký, chờ hoặc có mặt. Phiên QR gắn sự kiện và thời điểm hết hạn. |
| Đợt tuyển, đơn ứng tuyển và báo cáo | Mỗi bản ghi thuộc một cơ sở. Hồ sơ ứng tuyển có thể chuyển thành yêu cầu thêm thành viên. |
| Lượt thi | Định danh hội viên và cuộc thi, thứ tự câu hỏi, câu trả lời, thời điểm bắt đầu, hạn nộp và thời điểm nộp. Lưu điểm tự luận theo câu và kết quả cuối sau khi chấm. |

## 3. Thiết kế khi đưa vào vận hành

Dùng xác thực máy chủ với định danh riêng cho hội viên và tài khoản E-Office, lưu trữ tệp riêng tư và kiểm tra quyền theo đối tượng, đơn vị và nhiệm vụ. Xử lý phân quyền, duyệt, lịch sử và cấp GCN nhất quán trong giao dịch. Ràng buộc duy nhất áp dụng cho tài khoản cơ sở, tên đăng nhập, tham gia sự kiện và quyết định ghi nhận trên một hồ sơ. Thiết kế triển khai, lưu giữ và chuyển dữ liệu sẽ được chủ dự án duyệt trước khi đổi cơ sở dữ liệu. Bản mẫu hiện tại chưa có migration hay schema production.
