# 003 — Làm rõ kết quả phê duyệt trên bảng E-Office

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: MEDIUM
- **Category**: Purpose & frequency · Feedback
- **Estimated scope**: 3 tệp, một vùng kết quả và kiểu hiển thị riêng

## Problem

Cán bộ có thể xử lý nhiều hồ sơ liên tiếp tại `/workspace?section=approval`. Sau khi lưu, hộp thoại đóng và kết quả hiện phía trên bảng. Nếu gắn hiệu ứng vào mọi `Feedback`, lỗi nhập liệu và thông báo cũ cũng có thể phát lại. Cần đánh dấu riêng kết quả vừa ghi, giữ bảng và vị trí focus ổn định.

`src/components/operations/workspace-review.tsx:540–553`

```tsx
  function finishReview(ok: boolean) {
    if (ok) {
      setModalId(null);
      requestAnimationFrame(() => resultRef.current?.focus());
    }
    return ok;
  }

  return (
    <div className={styles.stack}>
      <div ref={resultRef} tabIndex={-1} className="empty:hidden">
        {!modalOpen && <>{feedback}<Feedback message={consultationResult} /></>}
      </div>
      <div className={styles.kanban4} aria-label="Bảng phê duyệt theo 4 mảng">
```

`src/components/operations/workspace-review.tsx:644–647`

```tsx
            change={(action, note) => edit(
              (current) => transitionContent(current, account, activeContent.id, action, note),
              `Đã ${action.toLowerCase()} “${activeContent.title}”.`
            ).then(finishReview)}
```

`src/components/operations/ui.tsx:68–78`

```tsx
    <>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {message && (
        <p role="status" className={styles.success}>
          {message}
        </p>
      )}
```

## Target

Chỉ dòng thành công mới của `ApprovalPanel` hiện từ độ mờ 0.65 đến 1 trong 140ms. Không dịch chuyển thẻ, cột hoặc tiêu đề. Giữ nguyên vị trí `resultRef`. Thêm CSS sau vào `src/components/operations/operations.module.css`.

```css
.approvalResult[data-motion="pointer"] > .success[role="status"] {
  transition: opacity 140ms var(--hsv-motion-out);
}
@starting-style {
  .approvalResult[data-motion="pointer"] > .success[role="status"] { opacity: 0.65; }
}
@media (prefers-reduced-motion: reduce) {
  .approvalResult[data-motion="pointer"] > .success[role="status"] {
    transition: opacity var(--hsv-motion-reduced) ease;
  }
  @starting-style {
    .approvalResult[data-motion="pointer"] > .success[role="status"] { opacity: 0.85; }
  }
}
```

Chế độ giảm chuyển động chỉ đổi độ mờ từ 0.85 đến 1 trong 120ms. Dùng trạng thái cuối ngay khi thiếu `@starting-style`. Không làm mờ vùng chứa focus.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. Dùng `styles` từ `src/components/operations/ui.tsx:66–81`. Hai loại `role="status"` và `role="alert"` đã tách riêng. `src/components/operations/workspace-review.tsx:540–546` đã đưa focus về kết quả sau thao tác.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Trong `ApprovalPanel` ở `src/components/operations/workspace-review.tsx:497`, lấy thêm `clearFeedback` từ `useChange`. Khi mở hồ sơ mới, xóa thông báo trước và đặt `consultationResult` về chuỗi rỗng. Dùng cùng một hàm mở cho các chỗ `setModalId(item.id)` trong bảng. Giữ nguyên khởi tạo từ URL.
2. Đặt cờ nguồn thao tác cục bộ trên phần tử gốc của ApprovalPanel bằng `onClickCapture` cho nút trong hộp thoại và `onKeyDownCapture` để xóa cờ khi bấm phím. Chụp nguồn của hành động cuối cùng tại thời điểm gọi `change`, trước `await`. Không suy ra từ việc người dùng đã mở hộp thoại bằng chuột.
3. Với `activeContent` và `selectedDossier`, thay `.then(finishReview)` bằng callback chuyển cả kết quả boolean và nguồn thao tác đã chụp. Chỉ khi `ok` đúng mới đặt cờ hiện phản hồi cho lượt này. Với tham vấn ở dòng 628–637 chỉ áp dụng khi có chuỗi kết quả mới. Với `MessageReview` không tạo thông báo thay thế nếu không có nội dung. Mặc định tĩnh nếu không xác định nguồn.
4. Gắn `styles.approvalResult` cạnh `empty:hidden` và `data-motion` vào div có `ref={resultRef}`. Giữ nguyên `tabIndex={-1}`, điều kiện `!modalOpen` và `requestAnimationFrame` chuyển focus. Để dòng trạng thái xuất hiện trong cùng lần render với cờ hợp lệ. Xóa cờ khi mở, hủy hoặc đóng không qua lưu. Không dùng key để gắn lại cả bảng.
5. Thêm CSS đích và biến dùng chung. Không dùng thời gian chờ để đóng hộp thoại hoặc đưa focus về kết quả.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/components/operations/workspace-review.tsx`
  - `src/components/operations/operations.module.css`
  - `src/app/globals.css`
- Không sửa `useChange`, `Feedback`, `Modal` hay các hàm phân quyền và xử lý nghiệp vụ. Không thêm hiệu ứng cho danh sách, lỗi, thao tác bàn phím hoặc kết quả do tab khác tạo.
- Giữ nguyên các phần tử, nhãn và nghiệp vụ ngoài các thay đổi nêu trên. Không thêm thư viện, không dùng `transition: all`, không nội suy kích thước hay khoảng cách bố cục. Mọi điều khiển phải dùng được ngay.
- Mốc commit chỉ nhận diện nhánh gốc. Các đoạn trích lấy từ cây làm việc có thay đổi chưa commit, gồm cả tệp mới. Đối chiếu nội dung trước khi sửa. Nếu luồng hay cấu trúc khác mô tả, dừng và báo chỗ lệch. Không khôi phục tệp về HEAD.

## Verification

**Mechanical** — Sau khi triển khai, chạy từ gốc dự án.

```sh
git diff --check
npm run lint
npx tsc --noEmit
npm test
npm run build
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/workspace-review.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/operations.module.css'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Trong phiên E-Office mẫu của Chủ tịch, mở mục Phê duyệt, chọn tin “Chuẩn bị Ngày hội các câu lạc bộ”, duyệt và kiểm tra tên tin trong thông báo. Focus chuyển về kết quả mà không đợi 140ms.
- Thử yêu cầu bổ sung có lý do, từ chối thiếu lý do, một hồ sơ GCN và đóng hộp thoại mới bằng Hủy. Không phát lại kết quả trước, lỗi hiện ngay, không có xác nhận sai.
- Thử xử lý hai hồ sơ liên tiếp và mở hồ sơ bằng URL. Ở 390 và 1440 px, không có thẻ bay ra khỏi hàng hoặc bảng lóe sáng.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. Chỉ dòng trạng thái mới thay đổi độ mờ. Kiểm tra viền focus và các cột không bị ảnh hưởng.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Độ mờ bắt đầu từ 0.85. Thử Enter để duyệt và Escape để hủy. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Mỗi phản hồi thành công do chuột hoặc chạm chỉ đổi độ mờ một lần. Thứ tự xử lý và quyền của từng tài khoản giữ nguyên.
