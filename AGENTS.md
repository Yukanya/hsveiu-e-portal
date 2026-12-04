<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## QUY TẮC KIẾN TRÚC BẮT BUỘC CỦA DỰ ÁN HSV EIU PORTAL

Dùng hướng dẫn này cho cả Codex và Antigravity. Trước khi thay đổi mã nguồn, giao diện hoặc cơ sở dữ liệu, đọc và tuân thủ các tài liệu sau từ gốc repo.

1. [Quy tắc chung và nghiệp vụ HSV EIU](GEMINI_RULES.md)
2. [Đặc tả sản phẩm](docs/01_PRD.md)
3. [Hệ thống thiết kế](DESIGN.md) và [quy chuẩn giao diện](docs/02_DESIGN_SYSTEM.md)
4. [Lược đồ cơ sở dữ liệu](docs/03_DATABASE_SCHEMA.md)

## Tài liệu theo phạm vi

- Với E-Office hoặc `/workspace`, đọc thêm [đặc tả E-Office](docs/04_EOFFICE_SPEC.md). Đối chiếu quy định nghiệp vụ liên quan trong `KNOWLEDGE/` khi cần xác minh nguồn.
- Với giao diện hoặc nội dung hiển thị, đọc thêm [bối cảnh sản phẩm](PRODUCT.md) và [quy chuẩn UI của repo](.agents/rules/ui-layout-standards.md). Dùng skill Impeccable cho tác vụ thiết kế hoặc review UI khi có sẵn. Sau khi sửa giao diện, kiểm tra trang bị ảnh hưởng trên trình duyệt và chạy `<thư-mục-skill>/scripts/impeccable detect <tệp>` từ gốc repo nếu đã cài Impeccable.
- Với câu hỏi về mã nguồn hoặc kiến trúc và sau khi sửa mã nguồn, làm theo [quy tắc Graphify](.agents/rules/graphify.md).

## Kiểm tra và bàn giao

- Sau thay đổi mã nguồn, chạy `npm run lint`, `npx tsc --noEmit` và `npm test` từ gốc repo. Chạy thêm `npm run build` khi thay đổi ảnh hưởng đến bản build hoặc cấu hình Next.js.
- Khi thay đổi nghiệp vụ, quy chuẩn UI hoặc schema, cập nhật tài liệu tương ứng. Nếu hai nguồn dự án mâu thuẫn và việc chọn một nguồn làm thay đổi nghiệp vụ, báo rõ điểm mâu thuẫn để chủ dự án quyết định.
- Khi chuyển việc giữa hai agent, ghi lại nhánh hoặc commit, mục tiêu, tài liệu liên quan, các kiểm tra đã chạy và việc còn lại. Xem [hướng dẫn dùng hai agent](README.md#10-contributor--ai-workflow-guidelines).

Use `agent-desktop` to see and operate desktop apps. Before the first use, run
`agent-desktop skills get desktop` and `agent-desktop skills get platform`, and follow them.
