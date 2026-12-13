# Mô hình dữ liệu HSV EIU Portal

## 1. Bản mẫu hiện tại

Bản mẫu chạy trên dữ liệu giả lập của trình duyệt. Mô hình TypeScript nằm ở src/lib/operations/model.ts. Phiên Hội viên và E-Office dùng hai khóa riêng trong sessionStorage. Trạng thái dùng chung giữa các màn hình nằm ở localStorage với khóa hsv-eiu-review-data-v1. Cổng công khai lấy nội dung đã công bố và chứng nhận mẫu đã ghi nhận ban hành. Các trang công khai tiếp tục đọc dữ liệu nội dung sẵn có.

Mọi thao tác ghi trạng thái dùng chung được xếp lượt bằng Web Locks hoặc giao dịch IndexedDB. Chỉ khởi tạo mẫu khi chưa có khóa dữ liệu. Khi đọc lỗi phải dừng ghi. E-Office lưu bản đang soạn theo tài khoản, loại nội dung, định danh bản ghi và UUID riêng cho từng nháp. Bản đang soạn kèm phiên bản nội dung đang sửa. Gỡ công bố lưu cờ ẩn trong danh sách định danh hiện có và thêm nhật ký công bố riêng để giữ ngày công bố gốc. Việc gỡ không làm mất quan hệ đăng ký, lượt thi, GCN hoặc lịch sử.

Tệp chọn từ máy lưu dưới dạng Blob trong IndexedDB của bản mẫu. Bản ghi và bản đang soạn chỉ lưu mã tham chiếu. Tệp cũ dạng URL hoặc dữ liệu nhúng tiếp tục mở được. Mỗi tệp mới tối đa 100 MB và dùng chung dung lượng trình duyệt cấp cho trang.

## 2. Thực thể và phạm vi

| Thực thể | Dữ liệu và mối quan hệ |
|---|---|
| Hội viên | Định danh cá nhân, email EIU, tên, MSSV và liên hệ. Hồ sơ do hội viên quản lý. Tài khoản đăng ký trong bản mẫu lưu thêm khóa, khoa, muối ngẫu nhiên và giá trị dẫn xuất PBKDF2 của mật khẩu. |
| Trang cá nhân | `profiles` theo định danh hội viên, lưu ảnh, vị trí ảnh bìa, giới thiệu, sở thích, thành tích `achievements` (tên, tháng YYYY-MM, đơn vị), mã sự kiện đã lưu `savedEvents`, các trường cho phép xem và mã chia sẻ ngẫu nhiên có thể đổi hoặc thu hồi. Số điện thoại dùng lại `members.contact`. |
| Chức vụ | `positions` lưu mã Hội viên, đơn vị, chức vụ, thời điểm, trạng thái, người duyệt và phản hồi. Duyệt không thêm quyền hay thay đổi `memberships`. |
| HSVPoint | `content.hsvPoints` là số nguyên không âm, mặc định 0. `contestAttempts.hsvPoints` chụp giá trị lúc mở lượt. `pointAwards` chỉ có một bản ghi cho mỗi cặp `memberId` và `contentId`, giữ tên, số điểm và thời điểm cộng. Không tính lại từ danh sách công bố. |
| Thẻ Hội viên | Chi hội lấy từ `memberships` của đơn vị loại `branch` chưa lưu trữ. Token chứa MSSV, họ tên, Chi hội và hạng lúc cấp, mã hóa base64url và ký HMAC-SHA256. Nội dung đọc được bởi người có liên kết. |
| Bài viết | `posts` lưu tác giả, nội dung, tham chiếu ảnh, khóa dấu mốc cũ nếu có, thời điểm tạo và sửa, cờ ghim và chia sẻ, lượt thích và bình luận. Chủ tường có thể ẩn và hiện lại bình luận. Quyền tương tác được kiểm tra lại khi lưu. |
| Báo cáo vi phạm | `violations` lưu mã bài viết, mã bình luận nếu có, người gửi, tác giả, thời điểm, lý do, bản sao nội dung khi báo cáo và lịch sử xử lý. Trạng thái ẩn do cán bộ và ẩn bình luận do chủ tường là hai cờ độc lập. Tách biệt với `tickets` và báo cáo cơ sở Hội. |
| Sổ tay phấn đấu riêng tư | `evidence` gồm mã minh chứng, chủ sở hữu, năm bắt đầu năm học, một trong năm tiêu chuẩn, tên, ghi chú và tệp. Trường `resultId` giới hạn một minh chứng cho mỗi cặp hội viên và kết quả. Tách biệt với hồ sơ xét danh hiệu và phiếu công việc. |
| Thông báo trực tiếp | `memberMessages` lưu tài khoản gửi, tiêu đề, nội dung, mức ưu tiên, danh sách mã Hội viên tại lúc gửi duyệt và thời gian. Thông báo của cơ sở là `sent` ngay. Thông báo Tuyên giáo chuyển từ `review` sang `sent` hoặc `rejected`, kèm người duyệt, thời điểm và phản hồi. Chỉ người nhận thấy bản đã gửi. Thông báo tới tài khoản đơn vị vẫn dùng `broadcasts`. |
| Thông báo hội viên | `memberRead` lưu các định danh thông báo đã đọc theo hội viên. Nội dung được tổng hợp từ dữ liệu tham gia, ứng tuyển, thi, GCN, tương tác và kết quả xử lý báo cáo liên quan. |
| Đơn vị | Mã ổn định, loại cơ sở, tổng số người do Ban nhập. Chi hội có khóa, khoa và STT từ mã, số nòng cốt đếm từ danh sách nhân sự. CLB, Đội, Nhóm có lĩnh vực và ngày thành lập. Đơn vị có thể được lưu trữ cùng tài khoản, thành viên và hồ sơ liên quan. Tài khoản được cấp dựa trên định danh đơn vị hiện có. |
| Khóa | Mặc định 21–26. `addedCohorts` lưu số khóa TCXDH đã mở. Hệ thống đọc thêm khóa từ Chi hội đang hoạt động và bổ sung tài khoản còn thiếu, giữ tên đăng nhập cùng mật khẩu đã cấp. |
| Hồ sơ của cơ sở | `unitRequests` lưu mã, loại `admission`, `core`, `join` hoặc `remove`, đơn vị, Hội viên, mã đơn tham gia nếu có, trạng thái và lịch sử. Hồ sơ gia nhập Chi hội bắt đầu ở `waiting`. Đề nghị từ chối, nòng cốt, thêm hoặc xóa thành viên chờ TCXDH ở `review`. Nếu bác đề nghị từ chối thì trả về `waiting`. Kết quả cuối cùng của hồ sơ là `approved` hoặc `rejected`. |
| Thành viên đơn vị | Cặp Hội viên và đơn vị, vai trò, nhóm `regular`, `core` hoặc `board` và căn cứ phê chuẩn nếu có. Bản ghi cũ thiếu nhóm được nhận diện ban điều hành qua chức vụ. Chỉ bản ghi Chi hội có nhóm `core` được tính nòng cốt. Phiếu chuyển Chi hội giữ `sourceUnitId` và `unitId` để kiểm tra trước khi chuyển. |
| Tài khoản E-Office | Tên đăng nhập duy nhất, tên hiển thị và phạm vi nghiệp vụ hoặc đơn vị. Tài khoản chức vụ cá nhân tách khỏi tài khoản email hội viên. |
| Phân quyền duyệt | Mỗi mảng có danh sách gồm tối đa hai chức vụ Phó Chủ tịch được giao. Chủ tịch có quyền trên cả bốn mảng. Riêng thông báo nhanh, Chủ tịch chỉ duyệt khi Tuyên giáo chưa được phân công. |
| Gỡ và xóa công bố | `deletedPublicIds` lưu nội dung đã gỡ còn có thể khôi phục. Khi xóa vĩnh viễn tin, hệ thống gỡ bản ghi khỏi `content`, giữ mã trong `erasedNewsIds` để chặn hiện lại tin mẫu. `publicationHistory` chỉ giữ tài khoản, thao tác và thời điểm xóa của tin đó. |
| Nội dung | Tin, sự kiện, cuộc thi, văn bản. Trạng thái, phạm vi công bố, tệp và lịch sử xử lý. Văn bản lưu cơ quan ban hành và cơ quan tham mưu ở hai trường riêng. Với dữ liệu cũ ghi tên ban chuyên môn ở ô ban hành, sổ văn bản dùng nhóm Ban Thư ký hoặc Ban Chấp hành đã lưu để xác định cơ quan ban hành. Trao đổi về đầu việc duyệt nội dung được lưu cùng bản ghi và tách khỏi phiên bản biên soạn. Sự kiện lưu hạn riêng tùy chọn `registrationDeadline` dạng YYYY-MM-DDTHH:mm theo giờ Việt Nam, ngày, khung giờ và căn cứ công nhận ngày tình nguyện nếu có. |
| Hồ sơ | Đề nghị GCN tiếp tục vận hành. Hồ sơ danh hiệu và khen thưởng cũ được lưu trữ. Liên kết hội viên, cơ sở hoặc sự kiện tương ứng. Ghi bước hiện tại, minh chứng, quyết định và lịch sử. |
| GCN đã cấp | Bản ghi tại thời điểm ban hành. Lưu định danh hội viên, mã GCN, số thứ tự, tên, MSSV, quyết định và số ngày tình nguyện đã công nhận. GCN mẫu đã cấp được bổ sung bản ghi theo mã đang tra cứu. |
| Yêu cầu | Tài khoản gửi, loại nghiệp vụ, phạm vi nhận, trạng thái, nội dung và lịch sử. Phiếu mượn kèm mã tài sản hoặc tên tài sản ngoài danh mục và khoảng ngày. Phiếu phòng lưu mã phòng, ngày giờ bắt đầu, kết thúc và số người dự kiến. Phiếu cũ có thể lưu ngày và buổi. Phiếu xin ý kiến lưu mảng, danh sách người có quyền lúc trình, người xử lý và trạng thái chờ Chủ tịch. Đề nghị hội viên kèm người và đơn vị. |
| Tài sản | Mã duy nhất, tên và số lượng nguyên không âm. Trạng thái đang mượn được tính từ các phiếu bàn giao và trả. |
| Lịch và việc | Tài khoản phụ trách, ngày hoặc giờ, hạn và trạng thái. Tổng quan kết hợp lịch và việc theo tài khoản. Đầu việc cá nhân có thể chưa có hạn. Đầu việc và mỗi lượt phản hồi lưu ghi chú cùng danh sách tệp. |
| Tham gia và điểm danh | Quan hệ hội viên với sự kiện có trạng thái đã đăng ký, chờ hoặc có mặt. Phiên QR gắn sự kiện và thời điểm hết hạn. |
| Đợt tuyển, đơn ứng tuyển và báo cáo | Mỗi bản ghi thuộc một cơ sở. Đơn `applications` ghi thời điểm, lý do và tên đợt nếu có. Khi đơn vị đồng ý, đơn chuyển sang `forwarded` cho đến khi TCXDH duyệt hoặc từ chối. Gỡ liên kết sau duyệt giữ lại hồ sơ Hội viên và lịch sử. |
| Lượt thi | Định danh hội viên và cuộc thi, thứ tự câu hỏi, câu trả lời, thời điểm bắt đầu, hạn nộp và thời điểm nộp. Lưu điểm tự luận theo câu và kết quả cuối sau khi chấm. |
| Yêu cầu báo cáo | `reportRequests` lưu mẫu câu hỏi, mã cơ sở nhận, hạn, minh chứng và lịch sử phát hoặc gia hạn. |
| Bài nộp | `submittedReports` lưu cơ sở gửi, mã yêu cầu nếu có, trạng thái và các phiên bản nội dung, câu trả lời, tệp, thời điểm nộp, dấu trễ và phản hồi. Mỗi cặp yêu cầu và cơ sở có tối đa một bài. `reports` giữ bản ghi cũ. |
| Sổ hoạt động | `activityRegister` lưu từng hoạt động nội bộ, mã loại và quy mô, thời gian, đơn vị, số liệu, liên kết, tóm tắt, đánh giá và phiên bản chỉnh sửa. |

Dữ liệu cũ có thể thiếu các trường mới. Bản xem qua liên kết hồ sơ chỉ nhận tên, các trường và bài viết được chọn. Liên kết thẻ là bản chụp độc lập, có thể mở từ trình duyệt khác. Tệp và quyền truy cập chỉ được mô phỏng trên cùng trình duyệt. Không dùng dữ liệu cá nhân thật để thử bản mẫu. Khi đưa vào vận hành, cần lọc dữ liệu trên máy chủ và xác minh quyền tải từng tệp sau mỗi lần thay đổi chia sẻ.

Lượt thi E-Office dùng `ownerPage` để nhận biết trang thi còn mở. Bài trắc nghiệm công khai lưu đáp án, mã lượt, hạn và cờ `pending` trong khóa theo tài khoản và cuộc thi. Lần nộp lại cùng mã không tăng số lượt. Bảng kết quả công khai lưu đáp án, số câu đúng và tổng câu của lần gần nhất, cùng điểm cao nhất và trạng thái từng đạt.

Kho tệp IndexedDB dùng khóa `created:<tham chiếu>` để nhận biết tệp mới. Khi gỡ tệp hoặc lưu thất bại, đối chiếu với dữ liệu, lịch sử, bản nháp và báo cáo trước khi dọn. Tệp cũ thiếu dấu này chỉ được dọn sau khi xác nhận. Khi xác nhận, kiểm tra lại tham chiếu của đúng danh sách vừa xem.

## 3. Thiết kế khi đưa vào vận hành

Dùng xác thực máy chủ với định danh riêng cho hội viên và tài khoản E-Office, lưu trữ tệp riêng tư và kiểm tra quyền theo đối tượng, đơn vị và nhiệm vụ. Xử lý phân quyền, duyệt, lịch sử và cấp GCN nhất quán trong giao dịch. Ràng buộc duy nhất áp dụng cho tài khoản cơ sở, tên đăng nhập, tham gia sự kiện và quyết định ghi nhận trên một hồ sơ. Thiết kế triển khai, lưu giữ và chuyển dữ liệu sẽ được chủ dự án duyệt trước khi đổi cơ sở dữ liệu. Bản mẫu hiện tại chưa có migration hay schema production.
