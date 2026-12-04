---
name: graphify
description: Tra cứu kiến trúc, mã nguồn hoặc quan hệ giữa các tệp của HSV EIU Portal qua knowledge graph. Dùng khi được yêu cầu query, explain, path, cập nhật hoặc dựng lại graph.
---

# Graphify cho HSV EIU Portal

Chạy từ gốc repo. Đường dẫn mặc định là `.`. Đối chiếu kết quả với mã nguồn và tài liệu hiện hành.

| Yêu cầu | Thao tác |
| --- | --- |
| Hỏi về kiến trúc hoặc mã nguồn | `graphify query "<câu hỏi>"` |
| Giải thích một khái niệm | `graphify explain "<khái niệm>"` |
| Tìm quan hệ | `graphify path "<A>" "<B>"` |
| Cập nhật graph sau khi sửa code | `graphify update .` để cập nhật AST cục bộ |
| Xem wiki hoặc báo cáo | Mở `graphify-out/wiki/index.md` nếu có, hoặc tra phần liên quan trong `graphify-out/GRAPH_REPORT.md` |

Bỏ trống thao tác như `/graphify` dùng pipeline đầy đủ của workflow cũ. Với pipeline đầy đủ, mở bộ hướng dẫn Graphify đã cài và các `references/` đi kèm. Trên máy đang dùng, bộ này ở `~/.gemini/config/skills/graphify/SKILL.md`. Dùng công cụ của phiên hiện tại để thực hiện các bước tương đương. Chỉ dùng API ngữ nghĩa bên ngoài khi người dùng đã đồng ý với backend và phạm vi tài liệu được gửi. Nếu cần một graph mới chỉ gồm mã nguồn, dùng `graphify extract . --code-only`. Tránh ghi đè graph có tài liệu khi chỉ được yêu cầu cập nhật code.

Khi thiếu CLI hoặc MCP, làm theo phương án tra cứu trong [quy tắc Graphify](../../rules/graphify.md). Khi dựng hoặc cập nhật graph, kiểm tra đầu ra được yêu cầu và báo rõ phần đã cập nhật.
