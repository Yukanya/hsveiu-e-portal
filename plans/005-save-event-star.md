# 005 — Phản hồi khi nhấn ngôi sao lưu sự kiện

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: LOW
- **Category**: Physicality & origin · Feedback
- **Estimated scope**: 3 tệp, một nút dùng chung và CSS cho SVG

## Problem

`SaveEvent` dùng chung ở `src/app/(public)/page.tsx:1053`, `src/app/(public)/su-kien/page.tsx:754` và `:969`, cùng `src/components/operations/member-activities.tsx:411`. Khi chạm nút, màu nền và phần tô biểu thị trạng thái lưu. Cần phản hồi lực nhấn rất ngắn, phân biệt rõ với kết quả ghi. Ở tab đã lưu, phần tử có thể biến mất ngay khi bỏ lưu.

`src/components/operations/save-event.tsx:29–43`

```tsx
  async function toggle(id: string) {
    setBusy(true);
    setError('');
    try {
      await saveMemberChange(id, (current, actor) => {
        const ids = new Set(current.profiles?.[id]?.savedEvents);
        if (saved) ids.delete(event.id);
        else ids.add(event.id);
        return updateProfile(current, actor, { savedEvents: [...ids] });
      });
    } catch {
      setError('Chưa lưu được. Hãy thử lại.');
    } finally {
      setBusy(false);
    }
```

`src/components/operations/save-event.tsx:47–58`

```tsx
      <button
        className={css.star}
        type="button"
        title={saved ? 'Bỏ lưu' : 'Lưu sự kiện'}
        aria-label={label}
        aria-pressed={saved}
        disabled={busy}
        onClick={() => void toggle(member.id)}
      >
        <Star size={20} fill={saved ? 'currentColor' : 'none'} />
      </button>
      {error && <small role="alert">{error}</small>}
```

`src/components/operations/member.module.css:901–919`

```css
.star {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: #36526e;
  min-height: 44px;
  width: 44px;
  cursor: pointer;
  border: 1px solid #dbe3ed;
  background: white;
  border-radius: 50%;
}
.star:hover,
.star[aria-pressed='true'] {
  color: #936204;
  background: #fff7dc;
  border-color: #d2af59;
}
```

`src/components/operations/member-activities.tsx:295–301`

```tsx
    .filter((item) => {
      const entry = registered.find((row) => row.eventId === item.id);
      if (selected) return item.id === selected;
      if (view === 'saved')
        return state.profiles?.[member.id]?.savedEvents?.includes(item.id) && !isPublicationHidden(state, item.id);
      if (history) return entry?.status === 'present';
      if (calendar) return entry && entry.status !== 'present';
```

## Target

Chỉ thay đổi SVG 20 px, giữ nguyên vùng nhấn 44 × 44 px và viền. Nhấn thu nhẹ từ 1 về 0.97 trong 100ms, trả về 1 trong 160ms. Phần tô đặc vẫn do `saved` quyết định. Đặt CSS trong `src/components/operations/member.module.css` sau `.star`.

```css
button.star[data-motion="pointer"] > svg {
  transform-origin: center;
  transform: scale(1);
  transition: transform 160ms var(--hsv-motion-out);
}
button.star[data-motion="pointer"][data-pressed="true"] > svg {
  transform: scale(0.97);
  transition-duration: 100ms;
}
@media (prefers-reduced-motion: reduce) {
  button.star[data-motion="pointer"] > svg,
  button.star[data-motion="pointer"][data-pressed="true"] > svg {
    transform: none;
    transition: opacity var(--hsv-motion-reduced) ease;
  }
  button.star[data-motion="pointer"][data-pressed="true"] > svg { opacity: 0.8; }
}
```

Giảm chuyển động thay lực nhấn bằng opacity 1 → 0.8 → 1, 120ms mỗi chiều. Không thêm hiệu ứng hover. Trên bàn phím, trạng thái lưu vẫn cập nhật đồng bộ với kết quả ghi.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. Tham khảo `src/app/globals.css:240–249` về phản hồi nhấn, nhưng không gắn lớp `portal-press` lên nút vì lớp đó thu cả vùng bấm. Dùng `css.star` và `aria-pressed` như `src/components/operations/save-event.tsx:48–56`.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Tại `src/components/operations/save-event.tsx:12`, khai báo trạng thái tương tác trước các nhánh trả sớm. Dùng pha `idle | down | up`. Khi idle không có `data-motion`. Khi down hoặc up, gắn `data-motion="pointer"`. Chỉ down có `data-pressed="true"`.
2. Đặt handler lên nút đã đăng nhập. Với `onPointerDown` chỉ nhận con trỏ chính và nút trái khi không busy. Chuyển sang down. Đưa về up khi nhận `pointerup`, `pointercancel`, `pointerleave` hoặc mất capture. Chuyển sang idle nếu kích hoạt bàn phím. Không gọi toggle từ các sự kiện này, không chặn cuộn cảm ứng.
3. Giữ `onClick` là nguồn ghi duy nhất. Click hợp lệ gọi `toggle(member.id)` ngay. Khi thả tay, nút trở về kích thước bình thường dù thao tác ghi đang chờ. Chỉ khi lưu thành công mới đổi `fill` và `aria-pressed`. Nếu lỗi, sao giữ đúng dữ liệu cũ, hiển thị cảnh báo hiện có.
4. Thêm CSS đích và biến dùng chung. Tránh timeout giữ nút thu nhỏ. Khi mục biến mất khỏi tab đã lưu, chấp nhận unmount ngay. Không trì hoãn điều hướng hoặc sửa danh sách để chờ 160ms.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/components/operations/save-event.tsx`
  - `src/components/operations/member.module.css`
  - `src/app/globals.css`
- Không tác động liên kết đăng nhập của khách, logic ẩn sao nếu tắt dịch vụ, thao tác đăng ký, số chỗ hoặc trạng thái của các sự kiện khác. Không thêm nhịp nảy hay xoay.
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
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/save-event.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/member.module.css'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Đăng nhập Hội viên. Lưu và bỏ lưu từ trang chủ, danh sách và hộp thoại `/su-kien` rồi kiểm tra `/portal?section=activities&view=saved`. SVG đổi trạng thái, kích thước nút không đổi.
- Trên điện thoại thật, chạm nhanh, ấn giữ rồi kéo ra ngoài, bắt đầu cuộn từ vùng sao. Kiểm tra không mắc trạng thái nhấn. Dùng hai tab và mô phỏng lỗi lưu trong môi trường thử, không tô sao trước kết quả.
- Khách bấm sao vẫn được đưa tới đăng nhập, chế độ tắt dịch vụ không hiển thị nút. Bỏ lưu trong danh sách đã lưu không tạo hàng trống.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. SVG đổi tỷ lệ quanh tâm, không vượt 1. Thả trước 100ms phải đảo chiều từ giá trị hiện thời, nút 44px không di chuyển.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Tỷ lệ SVG giữ nguyên, chỉ đổi độ mờ lúc chạm. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Một click tạo tối đa một lần lưu. Khi kết thúc, trạng thái sao giống nhau ở mọi vị trí hiển thị và thao tác không làm thay đổi đăng ký.
