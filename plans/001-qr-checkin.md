# 001 — Xác nhận điểm danh và số HSVPoint vừa nhận

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: MEDIUM
- **Category**: Missed opportunities · Feedback
- **Estimated scope**: 3 tệp, một trạng thái cục bộ, một biểu tượng và CSS

## Problem

Ở `/portal?section=activities&view=calendar`, một lần điểm danh đổi nội dung trạng thái, bỏ nút xác nhận và có thể làm sự kiện rời lịch. Trên điện thoại, hai câu báo thành công ở hai vị trí cạnh tranh nhau. Cần một dấu xác nhận rõ ngay cạnh kết quả, chỉ phát khi người dùng vừa điểm danh thành công. `done` cũng đúng khi mở lại trang nên không thể dùng riêng biến này làm tín hiệu.

`src/components/operations/member-checkin.tsx:121–129`

```tsx
        {scanned && (
          <p role="status">
            {done
              ? 'Đã điểm danh'
              : valid
                ? state.content.find((row) => row.id === session.eventId)?.title
                : 'QR không hợp lệ, đã hết hạn hoặc thuộc sự kiện khác.'}
          </p>
        )}
```

`src/components/operations/member-checkin.tsx:134–141`

```tsx
            onClick={() =>
              void run(
                () => saveMemberChange(member.id, (current) => checkInMember(current, member.id, scanned)),
                'Điểm danh thành công.'
              )
            }
          >
            Xác nhận điểm danh
```

`src/lib/operations/workflows.ts:643–649`

```ts
  if (!row || row.status !== 'registered') throw new Error('Cần có suất đăng ký đã xác nhận để điểm danh.');
  const event = state.content.find(item => item.id === session.eventId);
  const updated = awardPoints(state, memberId, session.eventId, event?.hsvPoints ?? 0);
  return {
    ...updated,
    registrations: state.registrations.map((entry) =>
      entry === row ? { ...entry, status: 'present' } : entry
```

`src/lib/operations/points.ts:26–32`

```ts
  const awards = state.pointAwards ?? [];
  if (
    !Number.isSafeInteger(points) ||
    points <= 0 ||
    awards.some((row) => row.memberId === memberId && row.contentId === contentId)
  )
    return state;
```

## Target

Giữ một dòng `role="status"` hiện ngay “Đã điểm danh”. Khi lượt vừa ghi nhận thêm điểm, nối “ · +N HSVPoint” với số thực nhận. Thêm dấu `Check` 18 px từ lucide-react ở đầu dòng, `aria-hidden="true"`, màu `var(--status-success-text)`. Chỉ dấu này chuyển từ `scale(0.9)` về `scale(1)` trong 220ms. Chữ và số điểm đứng yên. Dùng CSS Module trong `src/components/operations/member.module.css`.

```css
.checkinMark {
  transform-origin: center;
  transform: scale(1);
  opacity: 1;
}
.checkinMark[data-enter="true"] {
  transition: transform 220ms var(--hsv-motion-out), opacity 220ms var(--hsv-motion-out);
}
@starting-style {
  .checkinMark[data-enter="true"] { transform: scale(0.9); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .checkinMark[data-enter="true"] { transition: opacity var(--hsv-motion-reduced) ease; }
  @starting-style {
    .checkinMark[data-enter="true"] { transform: scale(1); opacity: 0.8; }
  }
}
```

Khi giảm chuyển động, dấu chỉ rõ dần trong 120ms. Trình duyệt thiếu `@starting-style` hiển thị trạng thái cuối ngay.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. Làm theo `src/components/operations/ui.tsx:43–63`. `run` trả về thành công hoặc thất bại và giữ chỗ hiển thị lỗi. `src/lib/operations/store.ts:126–148` ghi dữ liệu rồi mới trả về trạng thái.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Trong `CheckIn` tại `src/components/operations/member-checkin.tsx:95`, giữ cờ đang ghi và kết quả cục bộ gồm `memberId, eventId, code, points, pointer`. Khởi tạo kết quả rỗng. Xóa khi bắt đầu quét mã mới, vô hiệu lần chờ cũ bằng mã lượt cục bộ. Khóa thao tác lặp trong lúc ghi và mở khóa trong `finally`.
2. Trong lần bấm “Xác nhận điểm danh”, chụp `event.detail > 0`, mã quét, tài khoản và sự kiện trước khi chờ. Chỉ gọi `saveMemberChange` một lần bên trong `run`. Ngay trong callback đang giữ lượt ghi, so sánh `current.pointAwards` và `next.pointAwards` với `next = checkInMember(current, member.id, scanned)`. Tìm đúng cặp `memberId + contentId`. Chỉ lấy `points` dương nếu trước đó không có bản ghi và sau đó có. Trả về `next`. Không gọi hàm cập nhật React hay ghi dữ liệu lần hai trong callback.
3. Truyền chuỗi thành công rỗng vào `run` để tránh thông báo lặp. Giữ `{feedback}` cho lỗi. Chỉ đặt kết quả cục bộ khi `await run(...)` trả `true` và vẫn là lượt hiện tại. Nếu `done` đến từ dữ liệu cũ hoặc tab khác, chỉ hiện chữ trạng thái tĩnh.
4. Gắn dấu mới vào dòng trạng thái khi có kết quả cục bộ khớp và `done` đúng. Chỉ đặt `data-enter="true"` khi kết quả đến từ chuột hoặc chạm. Giữ tên sự kiện, trạng thái QR hết hạn và lỗi phiên như trước. Bảo đảm chỉ có một vùng đọc kết quả, không đặt live region riêng lên số điểm.
5. Đặt CSS đích cạnh `.scanner` tại `src/components/operations/member.module.css:920`. Thêm biến dùng chung vào `src/app/globals.css`. Không thay kích thước nút quét.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/components/operations/member-checkin.tsx`
  - `src/components/operations/member.module.css`
  - `src/app/globals.css`
- Giữ nguyên `src/lib/operations/workflows.ts:628`, `src/lib/operations/points.ts:20`, sổ điểm, hạng thẻ, quyền camera và kiểm tra hạn phiên. Không tính điểm theo cấu hình sự kiện hiện tại hay chênh lệch tổng điểm.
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
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/member-checkin.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/member.module.css'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Với một sự kiện mẫu 5 HSVPoint có đăng ký đã xác nhận, mở phiên điểm danh bằng tài khoản Phong trào. Trên điện thoại thật quét mã bằng tài khoản Hội viên, bấm xác nhận hai lần nhanh. Kết quả chỉ hiện một “+5 HSVPoint” và sổ điểm chỉ thêm một bản ghi.
- Thử sự kiện 0 điểm, mã hết hạn, chưa đăng ký, ghi lỗi và trường hợp đã có điểm. Không báo điểm mới sai. Tải lại, quay về từ tab khác và đổi mã giữa hai lượt. Không phát lại dấu cũ.
- Ở chiều rộng 390 và 1440 px, kiểm tra dòng trạng thái vẫn đọc được khi mục vừa điểm danh rời “Lịch của tôi”.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. Dấu chỉ xuất hiện sau ghi thành công, không nảy vượt cỡ, không kéo theo chữ, mã QR hay thẻ.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Dấu chỉ đổi độ mờ từ 0.8 đến 1 trong 120ms. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Một lần ghi thành công cho đúng một phản hồi cục bộ. Số điểm hiển thị trùng với bản ghi mới và không phát lại trên lần mở sau.
