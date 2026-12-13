# 007 — Chỉ rõ trạng thái mở của Giới thiệu và Sổ tay

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: LOW
- **Category**: Missed opportunities · State indication
- **Estimated scope**: 4 tệp, hai điều khiển có sẵn và một CSS Module

## Problem

Trong Sổ tay, năm tiêu chuẩn có thể mở độc lập. Trên hồ sơ ở chiều rộng tối đa 760px, người dùng mở hoặc thu gọn phần Giới thiệu. Mũi tên hiện đổi góc ngay từ 45° sang 225°. Mục tiêu là giúp nhận ra chính xác hàng vừa mở, không kéo theo minh chứng, ảnh hoặc bài viết ở phía dưới.

`src/components/operations/member-profile.tsx:140–150`

```tsx
      <aside className={css.aside} data-open={expanded}>
        <button
          type="button"
          className={css.moreInfo}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Thu gọn thông tin cá nhân' : 'Xem thông tin cá nhân'}
        </button>
        {info && (
          <section>
```

`src/components/operations/member-records.tsx:226–235`

```tsx
          <details key={criterion} className={css.criterion}>
            <summary>
              <strong>{criterion}</strong>
              <span>
                <Paperclip size={15} />
                {items.length} minh chứng
              </span>
            </summary>
            <div className={styles.stack}>
              <p>{guidance[criterion]}</p>
```

`src/components/operations/member.module.css:643–655`

```css
.criterion summary::after {
  content: '';
  width: 9px;
  height: 9px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
  margin-right: 3px;
  flex: none;
}
.criterion[open] summary::after {
  transform: rotate(225deg);
}
```

`src/components/operations/member.module.css:814–827`

```css
  .moreInfo::after {
    content: '';
    width: 8px;
    height: 8px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  .moreInfo[aria-expanded='true']::after {
    transform: rotate(225deg);
  }
  .aside[data-open='false'] section {
    display: none;
  }
```

## Target

Giữ hai góc sẵn có. Khi nhấn chuột hoặc chạm, mũi tên xoay quanh tâm trong 180ms theo cả hai chiều. Nội dung mới mở xuất hiện từ `translateY(-4px)`, opacity 0 đến 1 trong 160ms. Khi đóng, ẩn nội dung ngay theo hành vi đang có, chỉ đảo chiều mũi tên. Thêm quy tắc vào `src/components/operations/member.module.css`.

```css
.criterion[data-motion="pointer"] > summary::after,
.aside[data-motion="pointer"] > .moreInfo::after {
  transform-origin: center;
  transition: transform 180ms var(--hsv-motion-in-out);
}
.criterion[data-motion="pointer"][open] > div {
  transition: transform 160ms var(--hsv-motion-out), opacity 160ms var(--hsv-motion-out);
}
@starting-style {
  .criterion[data-motion="pointer"][open] > div {
    transform: translateY(-4px); opacity: 0;
  }
}
@media (max-width: 760px) {
  .aside[data-motion="pointer"][data-open="true"] > section {
    transition: transform 160ms var(--hsv-motion-out), opacity 160ms var(--hsv-motion-out);
  }
  @starting-style {
    .aside[data-motion="pointer"][data-open="true"] > section {
      transform: translateY(-4px); opacity: 0;
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .criterion[data-motion="pointer"] > summary::after,
  .aside[data-motion="pointer"] > .moreInfo::after { transition: none; }
  .criterion[data-motion="pointer"][open] > div,
  .aside[data-motion="pointer"][data-open="true"] > section {
    transition: opacity var(--hsv-motion-reduced) ease;
  }
  @starting-style {
    .criterion[data-motion="pointer"][open] > div,
    .aside[data-motion="pointer"][data-open="true"] > section {
      transform: none; opacity: 0.85;
    }
  }
}
```

Khi giảm chuyển động, mũi tên đổi góc tức thì. Nội dung chỉ hiện rõ từ 0.85 đến 1 trong 120ms. Trình duyệt không hỗ trợ hiệu ứng mở nội dung của details vẫn hiển thị nội dung ngay. Không thay thế hành vi HTML gốc.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. Giữ `<details>` và `<summary>` như `src/components/operations/member-records.tsx:226`. Ở `src/components/operations/member-profile.tsx:135`, `expanded` được khởi tạo từ tham số positions. Chỉ thêm dấu hiệu nguồn tương tác bên cạnh `data-open`, giống cách CSS Module hiện dựa vào thuộc tính trạng thái.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Trong `src/components/operations/member-records.tsx:227`, trên click của summary, đọc `event.currentTarget.parentElement` là details của chính hàng đó. Với `event.detail > 0`, đặt `dataset.motion = 'pointer'` trước khi trình duyệt bật tắt open. Nếu detail bằng 0 hoặc nhận keydown thì xóa thuộc tính. Không gọi preventDefault và không tự thay đổi open.
2. Ở `src/components/operations/member-profile.tsx:140–147`, làm tương tự trên nút mở với phần tử cha aside. Duy trì `setExpanded` và `aria-expanded`. Không đặt cờ pointer khi khởi tạo từ URL. Gỡ cờ sau khi hoàn tất hoặc khi chuyển sang bàn phím, không gỡ giữa hai lần bấm làm ngắt chiều xoay.
3. Giữ nguyên các góc gốc và quy tắc ẩn ở `src/components/operations/member.module.css:643–655` và `:814–827`. Chỉ thêm transition cho pseudo-element, nội dung trực tiếp dưới details mở và các section trực tiếp trong aside trên điện thoại. Không áp dụng lên toàn cột hay thẻ Hội viên.
4. Thêm biến CSS trong `src/app/globals.css`. Kiểm tra nội dung không chuyển động lại khi thay năm, nhập liệu, sửa minh chứng hoặc cập nhật bài viết. Không thêm độ trễ giữa các tiêu chuẩn.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/components/operations/member-profile.tsx`
  - `src/components/operations/member-records.tsx`
  - `src/components/operations/member.module.css`
  - `src/app/globals.css`
- Không đo chiều cao, không đổi cách lọc năm, không tự đóng tiêu chuẩn bên cạnh và không thêm hiệu ứng lên từng minh chứng. Không động đến lịch sử E-Office, dữ liệu riêng tư, quyền chia sẻ và thẻ Hội viên.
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
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/member-profile.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/member-records.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/member.module.css'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Tại `/portal?section=sv5t`, mở hai tiêu chuẩn, thử hàng trống và hàng có nhiều minh chứng. Nhấn liên tiếp ba lần vào một hàng, đổi năm và mở lại. Nội dung khớp đúng hàng, mũi tên phản ánh trạng thái cuối.
- Trên điện thoại thật thử `/portal` và `/portal?positions=1`. Tải lại liên kết mở sẵn phải tĩnh. Kiểm tra 375, 760, 761 và 1440px. Trên desktop Giới thiệu luôn đọc được.
- Dùng Enter và Space trên summary và nút mở. Tab tới liên kết trong hàng mở. Đóng phải loại nội dung đã ẩn khỏi thứ tự Tab ngay.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. Mũi tên chuyển 45° ↔ 225° theo góc hiện tại khi đổi ý giữa chừng. Khối nội dung chỉ đi 4px, không cuộn trang bằng mã.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Mũi tên đổi góc tức thì, chữ chỉ rõ dần trong 120ms khi mở bằng chạm. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Cả hai điều khiển có phản hồi nhất quán, trạng thái HTML và trợ năng chính xác, không thêm độ trễ khi đọc hoặc thao tác.
