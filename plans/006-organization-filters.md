# 006 — Mở bảng lọc Cơ sở Hội từ đúng nút kích hoạt

- **Status**: TODO
- **Commit**: fa806c2
- **Severity**: MEDIUM
- **Category**: Physicality & origin · Spatial consistency
- **Estimated scope**: 3 tệp, hai bảng lọc trong một cụm và CSS

## Problem

Ở `/workspace?section=organization`, hai bảng “Chi hội” và “CLB – Đội – Nhóm” dùng chung mép trái của `.orgFilters`. Nút bấm có tâm khác nhau. Ở khung 1440 px đã quan sát, hai tâm nằm cách mép trái bảng khoảng 143 và 254 px. Đây là số để đối chiếu, không phải tọa độ cố định. Trên điện thoại, cả hai bảng còn đổi sang một cột.

`src/components/operations/workspace-organization.tsx:517–525`

```tsx
          {([['branch', 'Chi hội', branchClusters], ['club', 'CLB – Đội – Nhóm', CLUB_CLUSTERS]] as const).map(([id, label, clusters]) => (
            <div key={id} className={styles.orgFilterCluster}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpenCluster(id); }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse' &&
                  !event.currentTarget.querySelector('.' + styles.orgClusterPanel)?.contains(document.activeElement)) {
                  setOpenCluster((current) => current === id ? undefined : current);
                }
              }}
```

`src/components/operations/workspace-organization.tsx:529–540`

```tsx
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || openCluster !== id) return;
                event.currentTarget.querySelector('button')?.focus();
                setOpenCluster(undefined);
              }}>
              <button type="button" id={`org-filter-${id}`} className={styles.filterPill}
                aria-pressed={kindFilter === id} aria-expanded={openCluster === id} aria-controls={`org-clusters-${id}`}
                onClick={() => { setKindFilter(id); setClusterFilter(undefined); setOpenCluster(id); }}>
                {label}
              </button>
              <div id={`org-clusters-${id}`} aria-labelledby={`org-filter-${id}`} role="group"
                className={styles.orgClusterPanel} hidden={openCluster !== id}>
```

`src/components/operations/operations.module.css:874–893`

```css
.orgFilters {
  position: relative;
  display: flex;
  gap: 0.5rem;
}

.orgFilterCluster {
  display: flex;
}

.orgClusterPanel:not([hidden]) {
  position: absolute;
  z-index: 5;
  inset-block-start: 100%;
  inset-inline-start: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4rem;
  width: min(30rem, calc(100vw - 5rem));
  max-height: min(20rem, 45vh);
```

`src/components/operations/operations.module.css:914–918`

```css

  .orgClusterPanel:not([hidden]) {
    width: 100%;
    grid-template-columns: minmax(0, 1fr);
  }
```

## Target

Cho bảng lựa chọn nhỏ mở từ mép trên, thẳng tâm nút kích hoạt. Thu phóng 0.97 → 1 đồng thời với opacity 0 → 1 trong 150ms. Khi rời chuột, đảo chiều trong 125ms. Chuyển trực tiếp giữa hai nút thì kết thúc bảng cũ ngay để tránh chồng chữ. Đặt CSS trong `src/components/operations/operations.module.css`. Chỉ đặt `transform-origin` động trên chính bảng.

```css
.orgClusterPanel[data-motion="pointer"]:not([hidden]) {
  transform: scale(1);
  opacity: 1;
  transition: transform 150ms var(--hsv-motion-out), opacity 150ms var(--hsv-motion-out);
}
.orgClusterPanel[data-motion="pointer"][data-leaving="true"]:not([hidden]) {
  transform: scale(0.97);
  opacity: 0;
  pointer-events: none;
  transition-duration: 125ms;
}
@starting-style {
  .orgClusterPanel[data-motion="pointer"]:not([hidden]) {
    transform: scale(0.97); opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .orgClusterPanel[data-motion="pointer"]:not([hidden]),
  .orgClusterPanel[data-motion="pointer"][data-leaving="true"]:not([hidden]) {
    transform: none;
    transition: opacity var(--hsv-motion-reduced) ease;
  }
  @starting-style {
    .orgClusterPanel[data-motion="pointer"]:not([hidden]) {
      transform: none; opacity: 0;
    }
  }
}
```

Khi giảm chuyển động chỉ dùng opacity 120ms. Hover chỉ kích hoạt nếu `event.pointerType === 'mouse'` và `matchMedia('(hover: hover) and (pointer: fine)').matches`. Trên màn hình cảm ứng dùng click thật. Điều hướng bằng phím, Escape và mất focus bằng Tab là tức thì.

## Repo conventions to follow

- Dự án dùng Next.js 16.4.6, React 19 và Tailwind CSS 4. Theo `src/components/operations/workspace-organization.tsx:529–540` giữ cặp ID `org-filter-*` và `org-clusters-*`, `aria-controls`, `aria-expanded`, `role="group"` và `hidden`. `src/components/operations/operations.module.css:901` có breakpoint 540px cần giữ.
- Trong `src/app/globals.css:3`, thêm các biến dưới đây vào `:root` nếu chưa có. Tái sử dụng biến cùng giá trị của kế hoạch đã làm. Không ghi đè biến mặc định của Tailwind, không đổi đường cong của banner, lưới hay hộp thoại dùng chung.

```css
:root {
  --hsv-motion-out: cubic-bezier(0.23, 1, 0.32, 1);
  --hsv-motion-reduced: 120ms;
}
```

## Steps

1. Trong `OrganizationPanel` cạnh `openCluster` ở `src/components/operations/workspace-organization.tsx:204` thêm `leavingCluster` cùng kiểu và nguồn mở. `openCluster` là trạng thái tương tác. Bảng đang thoát chỉ được vẽ, có `inert` và không bắt con trỏ. `hidden` đúng khi ID không phải bảng đang mở hoặc đang thoát.
2. Ở dòng 518–540 giữ điều kiện không đóng khi focus nằm trong bảng. Phân biệt hover có thiết bị phù hợp, click có `detail > 0` và phím. Khi mở bảng khác, xóa pha thoát và bộ hẹn giờ cũ trước khi hiển thị. Khi mở lại cùng bảng trong 125ms, giữ DOM để đảo chiều từ tỷ lệ hiện tại.
3. Đo một lần trong `useLayoutEffect` khi mở. Lấy `centerX = triggerRect.left + triggerRect.width / 2`. Lấy mép trái chưa biến đổi từ `offsetParent.getBoundingClientRect().left + offsetParent.clientLeft + panel.offsetLeft - offsetParent.scrollLeft` của bảng. Đặt trực tiếp `panel.style.transformOrigin` bằng `clamp(centerX - left, 0, panel.offsetWidth)` tính ra px, theo sau là `0px`. Dùng `Math.max` và `Math.min` cho clamp. Đo lại khi đổi kích thước trong lúc mở, dọn listener khi đóng. Không đo trong pointermove.
4. Khi rời chuột và có thể đóng, chuyển ID sang leaving, đặt `openCluster` về undefined và `aria-expanded` về false. Chỉ ẩn hẳn khi kết thúc opacity của chính bảng đúng ID ở pha thoát. Dọn dự phòng sau 180ms, xóa khi unmount hoặc mở lại. Không đưa focus vào phần tử inert.
5. Khi chọn bộ lọc, nhấn Escape, chuyển focus ra ngoài hoặc đổi cụm bằng bàn phím, kết thúc ngay cả hai pha. Giữ việc trả focus về nút ở dòng 531 và 547. Áp dụng CSS đích và biến dùng chung.

## Boundaries

- Chỉ sửa các đường dẫn dưới đây trong quá trình triển khai.
  - `src/components/operations/workspace-organization.tsx`
  - `src/components/operations/operations.module.css`
  - `src/app/globals.css`
- Giữ nguyên phân nhóm theo khoa, khóa, loại đơn vị, danh sách, truy vấn và thứ tự. Không thay vị trí bảng, không thêm khoảng chờ hover, không sửa menu toàn trang.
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
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/workspace-organization.tsx'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/components/operations/operations.module.css'
"$HOME/.agents/skills/impeccable/scripts/impeccable" detect 'src/app/globals.css'
```

Kỳ vọng các lệnh đều thành công, không phát sinh cảnh báo mới. Quét mã tĩnh chỉ là bước bổ sung. Kiểm tra giao diện bằng `npm run dev` với dữ liệu mẫu và phiên trình duyệt riêng.

**Feel check**

- Dùng tài khoản TCXDH tại `/workspace?section=organization`. Trên desktop 1440 px, rê từ Chi hội sang CLB rồi vào bảng. Không xuất hiện hai bảng chồng nhau. Rời rồi quay lại trước khi ẩn, nội dung vẫn bấm được.
- Kiểm tra 390, 540, 541 và 1440 px, zoom 200%. Tâm biến đổi nằm ngay dưới nút tương ứng kể cả khi đổi cỡ cửa sổ. Trên điện thoại thật, chạm để mở rồi cuộn trong bảng. Không phụ thuộc hover.
- Thử mở bằng Enter, duyệt bằng Tab, Escape trả focus. Bộ lọc phải cho đúng danh sách và không còn phần tử ẩn trong thứ tự Tab.
- Trong DevTools → Animations, đặt tốc độ 10%, dừng ở khung đầu, giữa và cuối. Theo dõi điểm ngay dưới tâm nút, điểm đó đứng yên khi các cạnh mở ra. Không đo lại mỗi khung hình. Kiểm tra đóng thật ở tốc độ 100% để loại ảnh hưởng của bộ hẹn giờ.
- Trong Rendering, bật `prefers-reduced-motion: reduce`. Không thu phóng, opacity mỗi chiều 120ms. Thử lại bằng bàn phím. Kích hoạt bằng phím hoặc công nghệ hỗ trợ phải cập nhật tức thì, không phát hiệu ứng mới.

**Done when** — Hai bảng có hai điểm xuất phát đúng vị trí, luôn chỉ có một bảng nhận thao tác, không phát sinh nhấp nháy khi đi qua lại.
