# 002 — Đưa thông báo đăng ký vào và ra từ cùng một cạnh

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: MEDIUM
- **Category**: Interruptibility · Spatial consistency
- **Estimated scope**: 2 tệp, một thông báo, vòng đời hiển thị và CSS có phạm vi

## Problem

Trên `/su-kien`, đăng ký, vào danh sách chờ, hủy và lỗi cùng sử dụng một thông báo cố định ở góc dưới. `null` gỡ ngay cả khối. Nếu người dùng đổi ý nhanh, đồng hồ của thông báo trước có thể đụng vào lúc kết quả mới xuất hiện khi bổ sung hiệu ứng thoát.

`src/app/(public)/su-kien/page.tsx:184–190`

```tsx
  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };
```

`src/app/(public)/su-kien/page.tsx:255–261`

```tsx
    try {
      const updated = await saveMemberChange(member.id, (current) => eventRegistration(current, member.id, id, false));
      const registration = updated.registrations.find((row) => row.memberId === member.id && row.eventId === id);
      showToast(registration?.status === 'waiting' ? 'Đã thêm vào danh sách chờ.' : 'Đã ghi nhận đăng ký. Xem lại trong Hồ sơ Hội viên.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Chưa lưu được đăng ký. Vui lòng thử lại.');
    }
```

`src/app/(public)/su-kien/page.tsx:1178–1189`

```tsx
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-[#133F68] text-white border-2 border-[#A68556] px-4 py-3 shadow-xl text-xs font-semibold font-sans flex items-center gap-2.5 max-w-sm"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Đóng thông báo"
              className="text-white/75 hover:text-white cursor-pointer ml-1"
```

## Target

Dùng một thông báo duy nhất. Mở từ dưới lên theo chiều cao thực của chính nó trong 220ms. Giữ mốc bắt đầu đóng tự động sau 3.500ms tính từ kết quả mới nhất. Đóng xuống dưới trong 160ms. Thay nội dung tại chỗ nếu đang mở. Thêm lớp `hsv-event-toast` vào đúng khối ở `src/app/(public)/su-kien/page.tsx:1179`. Đặt các quy tắc trong `src/app/globals.css`.

```css
.hsv-event-toast {
  transform: translateY(0);
  opacity: 1;
}
.hsv-event-toast[data-motion="pointer"] {
  transition: transform 220ms var(--hsv-motion-out), opacity 220ms var(--hsv-motion-out);
}
.hsv-event-toast[data-motion="pointer"][data-leaving="true"] {
  transform: translateY(100%);
  opacity: 0;
  pointer-events: none;
  transition-duration: 160ms;
}
@starting-style {
  .hsv-event-toast[data-motion="pointer"]:not([data-leaving="true"]) {
    transform: translateY(100%); opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .hsv-event-toast[data-motion="pointer"],
  .hsv-event-toast[data-motion="pointer"][data-leaving="true"] {
    transform: none;
    transition: opacity var(--hsv-motion-reduced) ease;
  }
  @starting-style {
    .hsv-event-toast[data-motion="pointer"]:not([data-leaving="true"]) {
      transform: none; opacity: 0;
    }
  }
}
```

Giảm chuyển động chỉ giữ đổi độ mờ 120ms mỗi chiều. Không chuyển động khi đăng ký, hủy hay đóng bằng bàn phím.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. Giữ cách hủy bộ hẹn giờ trong `src/app/(public)/su-kien/page.tsx:184` và cách dùng `role="status"` ở dòng 1180. `src/app/globals.css:313–334` đặt ngoại lệ giảm chuyển động sau quy tắc chính.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Đổi trạng thái tại `src/app/(public)/su-kien/page.tsx:172` thành một bản ghi `{id, text, pointer, leaving} | null` với mã tăng cục bộ. Không dùng mã đó làm React key. Giữ một bộ hẹn giờ đóng và một bộ hẹn giờ dự phòng cho việc tháo phần tử. Dọn cả hai khi rời trang.
2. Từ nút đăng ký và hủy ở dòng 1115 và 1130, truyền `event.detail > 0` vào hai handler rồi đến `showToast`, gồm cả nhánh lỗi. Giữ nguyên đường dẫn đăng nhập, trạng thái chờ và chuỗi do nghiệp vụ trả về.
3. Khi có thông báo mới, hủy cả hai bộ hẹn giờ, cập nhật cùng phần tử, đặt `leaving=false` và đếm lại 3.500ms. Đang thoát thì đảo chiều CSS từ vị trí hiện tại. Đang hiện thì chỉ thay chữ. Mọi callback cũ phải so mã hiện hành.
4. Cả nút đóng và hết thời gian dùng chung hàm đóng. Thao tác bàn phím gỡ ngay. Với chuột hoặc chạm đặt `leaving=true`, bật `inert` khi thoát. Nếu nút đóng có focus, trả focus về điều khiển còn hoạt động trong hộp thoại trước khi đặt inert. Không giành focus khi tự ẩn.
5. Chỉ gỡ khi `transitionend` của chính phần tử báo `opacity` đã về 0, mã vẫn đúng và vẫn đang thoát. Khi bị ngắt, bỏ qua sự kiện cũ. Dự phòng dọn sau 220ms kể từ yêu cầu đóng, hủy dự phòng khi nhận nội dung mới. Không đợi hiệu ứng để cập nhật đăng ký.
6. Giữ vị trí góc phải và giới hạn chiều rộng theo màn hình nhỏ. Bảo đảm thông báo không che nút hủy. Nếu 004 đã có, để thông báo là phần tử cùng cấp với lớp phủ, không lồng vào phần tử đang biến đổi.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/app/(public)/su-kien/page.tsx`
  - `src/app/globals.css`
- Không sửa `eventRegistration`, số chỗ, thời hạn, quyền, API, thời gian đọc 3.500ms hoặc hiệu ứng hộp thoại. Không thêm hàng đợi hay tạo nhiều vùng đọc.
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
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Tại `/su-kien` với tài khoản Hội viên, chọn một sự kiện còn hạn. Đăng ký và hủy ngay, sau đó thử sự kiện đủ chỗ có danh sách chờ và một lần lưu lỗi. Kiểm tra câu thông báo, số người đăng ký và trạng thái nút khớp nhau.
- Bấm đóng giữa lúc hiện, phát kết quả khác ngay lúc đang ẩn, rời trang rồi trở lại. Không xuất hiện thông báo cũ, không còn vùng bấm vô hình. Kiểm tra thông báo hai dòng ở 375 px, 390 px và desktop.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. Kiểm tra cả hai chiều theo cùng cạnh và việc đảo chiều giữa chừng, không nhảy về khung đầu. Đồng hồ đọc vẫn chạy theo thời gian thực.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Không còn trượt, chỉ mờ dần trong 120ms. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Chỉ có một thông báo, lần cuối đọc đủ 3.500ms nếu không đóng tay, không có lần đóng cũ xóa kết quả mới.
