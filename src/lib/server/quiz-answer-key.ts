// =============================================================================
// KHO ĐÁP ÁN VÀ GIẢI THÍCH TRẮC NGHIỆM PHÍA SERVER (CHỈ CHẠY TRÊN API ROUTE)
// Tuyệt đối không import tệp này vào bất kỳ Client Component nào để ngăn lộ
// correctIndex trên trình duyệt trước khi thí sinh bấm Nộp bài.
// =============================================================================

export interface ServerQuizAnswerEntry {
  correctIndex: number;
  explanation: string;
}

export const SERVER_QUIZ_ANSWER_KEY: Record<string, ServerQuizAnswerEntry> = {
  'quiz-01': {
    correctIndex: 2,
    explanation:
      'Theo QĐ 09/QĐ-HSV sửa đổi 2026, chuẩn Học tập tốt là GPA ≥ 3.00/4.00, tự động ưu tiên lấy điểm cao hơn giữa Điểm TB năm học (gia quyền tín chỉ) và Điểm tích lũy, kèm ≥ 01 tiêu chí phụ.',
  },
  'quiz-02': {
    correctIndex: 1,
    explanation:
      'Đơn vị đề nghị phải gửi tờ trình trước ít nhất 03 ngày qua Trưởng Ban TC-XDH trình Ban Thư ký; SLA xử lý và ban hành Quyết định tối đa 07 ngày làm việc (danh sách Phụ lục 1 sắp xếp MSSV tăng dần).',
  },
  'quiz-03': {
    correctIndex: 2,
    explanation:
      'Cấp cơ sở Hội gồm chính xác 25 Chi hội (QTKD: 06, Kỹ thuật: 06, CNTT: 07, KHSK: 06) cùng hệ sinh thái 30 CLB – Đội – Nhóm sinh viên EIU (trong đó 06 đơn vị trực thuộc trực tiếp HSV Trường).',
  },
  'quiz-04': {
    correctIndex: 1,
    explanation:
      '100% sự kiện hướng tới không sử dụng chai nhựa dùng một lần, kết hợp trạm nước EIU, ấn phẩm QR, Họp không giấy và EIU Green Giving.',
  },
  'quiz-05': {
    correctIndex: 2,
    explanation:
      'Chuẩn Tập thể SV5T yêu cầu đồng thời: 100% SV đăng ký phấn đấu + ≥ 30% SV đạt SV5T cấp Trường + 0% vi phạm pháp luật/quy chế.',
  },
  'cg-01': {
    correctIndex: 2,
    explanation:
      'Các hệ thống chính thức của EIU luôn sử dụng SSO Google Workspace trên tên miền xác thực .eiu.edu.vn, không bao giờ yêu cầu nhập mật khẩu hay OTP qua đường dẫn lạ.',
  },
  'cg-02': {
    correctIndex: 1,
    explanation:
      'Xác thực 2 yếu tố (2FA / Passkey) bổ sung lớp bảo vệ thứ hai độc lập với mật khẩu, giúp giảm hơn 99% nguy cơ chiếm quyền truy cập trái phép.',
  },
  'cg-03': {
    correctIndex: 0,
    explanation:
      'Kẻ gian thường tạo tâm lý khẩn cấp, né tránh xác minh bằng cuộc gọi thoại thông thường hoặc gặp trực tiếp, kèm hiện tượng méo hình/trễ tiếng AI.',
  },
  'cg-04': {
    correctIndex: 1,
    explanation:
      'Dữ liệu định danh cá nhân (CCCD, MSSV, ngày sinh) là mục tiêu hàng đầu của các đối tượng thu thập thông tin mạo danh.',
  },
  'cg-05': {
    correctIndex: 1,
    explanation:
      'Luôn đăng xuất hoàn toàn (Sign out) trên thiết bị dùng chung để bảo vệ phiên đăng nhập Hồ sơ Hội viên và dữ liệu học tập.',
  },
  'en-01': {
    correctIndex: 0,
    explanation:
      'Tiêu chuẩn Hội nhập tốt ghi nhận chứng chỉ ngoại ngữ đạt chuẩn quy định trường hoặc chứng nhận quốc tế (IELTS, TOEIC, VSTEP) làm minh chứng tiêu chí phụ.',
  },
  'en-02': {
    correctIndex: 1,
    explanation:
      'Giao tiếp chuyên nghiệp trong môi trường đại học quốc tế ưu tiên sự tôn trọng văn hóa, ngôn ngữ rõ ràng và cởi mở.',
  },
  'en-03': {
    correctIndex: 1,
    explanation:
      'Trích dẫn chuẩn (APA/IEEE) bảo đảm tính liêm chính học thuật và tôn trọng sở hữu trí tuệ của tác giả gốc.',
  },
  'en-04': {
    correctIndex: 1,
    explanation:
      'Ba trụ cột của Cộng đồng ASEAN gồm Chính trị – An ninh (APSC), Kinh tế (AEC) và Văn hóa – Xã hội (ASCC).',
  },
  'en-05': {
    correctIndex: 0,
    explanation:
      '17 Mục tiêu Phát triển Bền vững của Liên Hợp Quốc (UN SDGs) là kim chỉ nam trong Báo cáo Phát triển Bền vững EIU.',
  },
};
