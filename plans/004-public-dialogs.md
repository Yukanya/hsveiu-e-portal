# 004 — Thống nhất cách mở phiếu sự kiện, văn bản và hồ sơ cán bộ

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: MEDIUM
- **Category**: Cohesion & tokens · Preventing a jarring change
- **Estimated scope**: 5 tệp, ba trang công khai, một hook mới và CSS chung

## Problem

Ba hộp thoại công khai xuất hiện trực tiếp theo điều kiện React. Trang sự kiện còn xử lý tham số URL, trang văn bản có liên kết giữa văn bản và trang giới thiệu có nhiều nút mở cùng hồ sơ. Đóng sớm làm mất khung thoát. Giữ một bản sao DOM lại có thể gây trùng tiêu điểm và khóa cuộn.

`src/app/(public)/su-kien/page.tsx:192–203`

```tsx
  const closeEventModal = useCallback(() => {
    setSelectedModalEventId(null);
    if (typeof window !== 'undefined' && window.history) {
      const url = new URL(window.location.href);
      url.searchParams.delete('event');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  useNotificationOpened(preview && activeModalEvent ? PUBLIC_LINKS.event(activeModalEvent.id) : undefined);

  useFocusTrap(Boolean(activeModalEvent), eventModalRef, closeEventModal);
```

`src/app/(public)/su-kien/page.tsx:895–908`

```tsx
        {activeModalEvent && modalMeta && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeEventModal();
            }}
          >
            <div
              ref={eventModalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-event-title"
              tabIndex={-1}
              className="bg-white border-2 border-[#133F68] w-full max-w-2xl max-h-[90vh] flex flex-col my-auto shadow-2xl relative overflow-hidden focus:outline-none"
```

`src/app/(public)/van-ban/page.tsx:881–894`

```tsx
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDocModal();
          }}
        >
          <div
            ref={docModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-doc-title"
            tabIndex={-1}
            className="bg-white max-w-3xl w-full border-2 border-[#133F68] shadow-2xl overflow-hidden my-auto focus:outline-none"
```

`src/app/(public)/gioi-thieu/page.tsx:1056–1068`

```tsx
      {selectedStaff && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4 overflow-y-auto"
          onClick={closeStaffModal}
        >
          <div
            ref={staffModalRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Hồ sơ cán bộ ${selectedStaff.fullName}`}
            tabIndex={-1}
            className="bg-white max-w-xl w-full border-2 border-[#133F68] shadow-2xl overflow-hidden my-auto focus:outline-none"
            onClick={(e) => e.stopPropagation()}
```

`src/hooks/use-focus-trap.ts:41–52`

```ts
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (activeModalLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
```

## Target

Dùng cùng một lớp cho phần tử `role="dialog"`. Mở từ tâm trong 220ms, đóng về tâm trong 200ms. Khung tối chỉ đổi độ mờ, không chuyển động bộ lọc nền. Đặt CSS trong `src/app/globals.css`, dùng `data-motion` và `data-phase` trên lớp phủ trực tiếp bao ngoài hộp thoại.

```css
.hsv-public-overlay[data-motion="pointer"] {
  opacity: 1;
  transition: opacity 220ms var(--hsv-motion-out);
}
.hsv-public-overlay[data-motion="pointer"] > .hsv-public-dialog {
  transform-origin: center;
  transform: translateY(0) scale(1);
  transition: transform 220ms var(--hsv-motion-out);
}
.hsv-public-overlay[data-motion="pointer"][data-phase="closing"] {
  opacity: 0;
  transition-duration: 200ms;
}
.hsv-public-overlay[data-motion="pointer"][data-phase="closing"] > .hsv-public-dialog {
  transform: translateY(6px) scale(0.97);
  transition-duration: 200ms;
}
@starting-style {
  .hsv-public-overlay[data-motion="pointer"] { opacity: 0; }
  .hsv-public-overlay[data-motion="pointer"] > .hsv-public-dialog {
    transform: translateY(6px) scale(0.97);
  }
}
@media (prefers-reduced-motion: reduce) {
  .hsv-public-overlay[data-motion="pointer"],
  .hsv-public-overlay[data-motion="pointer"][data-phase="closing"] {
    transition: opacity var(--hsv-motion-reduced) ease;
  }
  .hsv-public-overlay[data-motion="pointer"] > .hsv-public-dialog,
  .hsv-public-overlay[data-motion="pointer"][data-phase="closing"] > .hsv-public-dialog {
    transition: none;
    transform: none;
  }
}
```

Ở chế độ giảm chuyển động, bỏ trượt và thu phóng cả ở khung đầu, chỉ giữ opacity 120ms. Chặn quy tắc transform trong `@starting-style` bằng `@media (prefers-reduced-motion: no-preference)` khi tích hợp. Mở từ đường dẫn trực tiếp, kích hoạt phím và Escape đều tức thì.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. `src/app/globals.css:271–289` và `src/components/operations/ui.tsx:515` đã tách lớp phủ khỏi khung nội dung. Giữ cấu trúc đó, tránh gắn thêm `portal-modal-sheet` vốn có animation riêng. Tái sử dụng `src/hooks/use-focus-trap.ts:31` như hiện tại.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Tạo `src/hooks/use-public-dialog-motion.ts` với hook `usePublicDialogMotion(isOpen, closeNow)` trả về `openFromPointer`, `requestClose`, `closeImmediately` và `overlayProps`. Chỉ quản lý nguồn thao tác, pha và việc dọn callback. Dữ liệu được chọn vẫn thuộc từng trang. Bật pha mở trong cùng lượt cập nhật lựa chọn. Mặc định nguồn tĩnh, chỉ đặt pointer từ click có `detail > 0`. Không dùng listener toàn cục.
2. Trong `src/app/(public)/su-kien/page.tsx:244` truyền nguồn vào `openEventModal` từ các nút dòng 708, 745, 805. Trong `src/app/(public)/van-ban/page.tsx:701` dùng cùng cách cho cả danh sách di động và bảng. Chọn tài liệu liên quan ở dòng 1050 chỉ thay nội dung, không phát lại hiệu ứng mở.
3. Trong `src/app/(public)/gioi-thieu/page.tsx:65` truyền loại click cùng đối tượng từ nút chọn cán bộ đến callback `onSelect`. Đồng bộ các nút gọi `openStaffById` tại dòng 977 và 1006. Giữ nguyên dữ liệu được phép hiển thị. Chỉ thêm lớp CSS, thuộc tính và handler vào hai phần tử đang có trên mỗi trang.
4. Với nút đóng hoặc nhấn đúng nền ngoài bằng chuột, `requestClose` đặt pha closing và giữ nguyên nội dung, khóa cuộn và bẫy focus tới khi hoàn tất. Chặn gửi lại thao tác trong lúc đóng. Không cho click xuyên lớp phủ. Tại `transitionend` chỉ nhận `opacity` từ chính overlay và chỉ khi vẫn closing. Gọi `closeNow` đúng một lần. Dự phòng 250ms nếu mất sự kiện, 160ms ở chế độ giảm, đóng ngay nếu không có transition.
5. Dùng hàm đóng gốc làm `closeNow` để giữ việc xóa tham số event và lựa chọn riêng từng trang. Truyền `closeImmediately` vào `useFocusTrap` cho Escape. Khi dùng bàn phím, chuyển trang hay gặp hành động bắt buộc điều hướng, bỏ qua pha thoát. Hủy bộ hẹn giờ khi đổi trạng thái, unmount hoặc mở lại. Khi đảo chiều, giữ cùng DOM và bỏ qua kết thúc cũ.
6. Đặt CSS đích và biến dùng chung trong `src/app/globals.css`. Không thay đổi thứ tự lớp của thông báo đăng ký. Nếu 002 đã được áp dụng, thông báo phải hoạt động cả trong lúc hộp thoại còn mở.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/app/(public)/su-kien/page.tsx`
  - `src/app/(public)/van-ban/page.tsx`
  - `src/app/(public)/gioi-thieu/page.tsx`
  - `src/hooks/use-public-dialog-motion.ts`
  - `src/app/globals.css`
- Không sửa hook `useFocusTrap`, hộp thoại thi, thành phần dùng chung của E-Office, cách đăng ký, bản in PDF hay nội dung cán bộ. Không chuyển các trang sang thư viện hộp thoại mới.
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
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/(public)/su-kien/page.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/(public)/van-ban/page.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/(public)/gioi-thieu/page.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Tại `/su-kien` mở từ thẻ rồi đóng bằng dấu ×, nền và Escape. Thử liên kết có `?event=`, quay lại trang và đăng ký. Kiểm tra URL không bị xóa sớm hay bị ghi lại sau điều hướng.
- Ở `/van-ban`, thử “Xem văn bản” từ bảng và danh sách, chuyển liên tiếp giữa văn bản liên quan. Ở `/gioi-thieu` → Cơ cấu tổ chức cấp trường, mở cán bộ từ thẻ và nút điều phối. Đóng trả focus đúng nút, trang cuộn lại bình thường.
- Thử bấm đóng ngay khi mở và Escape khi đang thoát. Dùng Tab, Shift+Tab, thiết bị cảm ứng 390 px và desktop 1440 px. Kiểm tra chỉ một dialog, không có overlay sót hay nút bấm xuyên nền.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. Khung luôn ở tâm, chỉ lệch 6px theo trục dọc. Khi kiểm tra thoát ở tốc độ 10%, tạm dừng tại breakpoint bộ hẹn giờ dự phòng nếu đồng hồ chạy nhanh hơn DevTools. Xác nhận thời gian thực ở tốc độ 100%.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Chỉ khung phủ đổi độ mờ, transform tính toán của hộp thoại là none. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Cả ba trang có cùng nhịp. Escape đóng ngay, chuỗi mở rồi đóng nhanh không nhấp nháy, không kẹt cuộn và không nhân đôi nội dung.
