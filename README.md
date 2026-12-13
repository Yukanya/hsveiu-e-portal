# HSV EIU Portal

**Cổng Thông tin Điện tử & E-Office Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông (Khóa II, Nhiệm kỳ 2026 – 2028)**

> *“Trí sáng - Đồng tâm - Vươn tầm - Cất cánh”*

HSV EIU Portal is the unified digital portal, student-services platform, and paperless E-Office for the **Vietnam Student Association at Eastern International University (HSV EIU)** for Term II (2026–2028). Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS v4**, it implements EIU's institutional design language alongside HSV EIU's official bylaws, organizational hierarchy, volunteer-day rules, e-certificate workflows, and *"Sinh viên 5 Tốt"* (5-Good Student) evaluation standards.

---

## Table of Contents

1. [Project Scope & Architecture](#1-project-scope--architecture)
2. [Current Implementation Status](#2-current-implementation-status)
3. [Tech Stack](#3-tech-stack)
4. [Prerequisites & Machine Setup](#4-prerequisites--machine-setup)
5. [Environment Variables](#5-environment-variables)
6. [Available Scripts & Verification](#6-available-scripts--verification)
7. [Testing Member and E-Office Accounts](#7-testing-member-and-e-office-accounts)
8. [Repository Structure](#8-repository-structure)
9. [Domain Rules & Design Standards](#9-domain-rules--design-standards)
10. [Contributor & AI Workflow Guidelines](#10-contributor--ai-workflow-guidelines)
11. [Team & Credits](#11-team--credits)

---

## 1. Project Scope & Architecture

The application is organized into **three Next.js App Router route groups** serving distinct audiences:

### 1.1 Public Portal — `src/app/(public)` (No Login Required)
* **`/`** — Home page featuring the angled polygon Hero banner, Bento Showcase ("Khám phá HSV EIU"), Bento Magazine editorial news, SV5T event filter pills, and the *Gương sáng Sinh viên 5 tốt* infinite seamless carousel.
* **`/gioi-thieu`** — Introduction to HSV EIU and Term II Executive Board / Inspection Committee structure.
* **`/tin-tuc` & `/tin-tuc/[slug]`** — News hub (feathered-scrim carousel + 3×3 grid with pagination) and article detail pages, synced with `[HSV NEWS]` data.
* **`/su-kien`** — Event calendar with multi-criteria filtering (status tags, volunteer days, training points `+1 ĐRL`, time of day, location) and registration modal.
* **`/to-chuc` & `/to-chuc/[slug]`** — Directory and micro-sites for the **25 Faculty Branches** (`CIT`, `BBS`, `SET`, `SNS`) and **30 Clubs / Teams / Groups**.
* **`/cuoc-thi`** — Public overview and entry point for Online Quiz competitions.
* **`/van-ban`** — Public archive of HSV EIU decisions, notices, and guidelines.
* **`/tra-cuu-gcn`** — E-Certificate & Recognition Decision verification portal (by student ID / decision / certificate code).

### 1.2 Student & Member Portal — `src/app/(student-portal)`
* **`/portal`** — Personal profile with a cover, avatar, achievements, positions reviewed by `tcxdh`, posts, upcoming actions, notifications, submitted applications, saved events, QR check-in, contests and certificates. The private *Sinh viên 5 tốt* notebook stores evidence by school year and criterion. It does not submit award applications.
* **`/the-hoi-vien/[token]`** — Signed membership card snapshot for confirmed branch members. Anyone with the URL can view the name, branch, HSV student number and rank across devices. HSVPoint is awarded once per successful event check-in or passed contest and has no annual reset.
* **`/hoi-vien/[token]`** — Optional, revocable profile link. The review build works across tabs in the same browser profile and origin only. Guests see selected content. Signed-in members can like, comment and report shared content. Only `tg_tgpt` and `ct` see the moderation view when reports exist. Reports do not create tickets.
* Campus photography from the EIU website is used for the [default cover](https://eiu.edu.vn/wp-content/uploads/2025/05/banner-eiu-6.jpg) and [sample post](https://eiu.edu.vn/wp-content/uploads/2025/10/banner-eiu-3.jpg).
### 1.3 E-Office — `src/app/(workspace)`
* **`/workspace`** — E-Office for leadership and unit accounts. The desk opens with tasks and pending reviews, with upcoming appointments alongside. See the [account and workflow specification](docs/04_EOFFICE_SPEC.md).


## 2. Current Implementation Status

The current review build uses sample accounts and data in the browser. The public portal shows the published prototype records alongside its existing content. The [data model](docs/03_DATABASE_SCHEMA.md) records the interfaces to review before adding production authentication, authorization and storage.

---

## 3. Tech Stack

| Layer | Technology | Version / Notes |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.4.6` (`cacheComponents: true`, `partialPrefetching: true`) |
| **UI Library** | React / React DOM | `19.3.0` |
| **Language** | TypeScript | `^5` (`strict: true`, path alias `@/*` → `./src/*`) |
| **Styling** | Tailwind CSS | `^4` with `@tailwindcss/turbopack` |
| **Icons** | `lucide-react` | `^1.63.0` |
| **Typography** | `next/font/google` | `Montserrat`, `Be Vietnam Pro`, `Crimson Text` (Vietnamese subset) |
| **Linting** | ESLint | `^9` with `eslint-config-next` (`16.4.6`) |
| **Planned Backend** | Supabase | Auth, PostgreSQL 15+ (RLS), Storage, Realtime (per `docs/03_DATABASE_SCHEMA.md`) |

---

## 4. Prerequisites & Machine Setup

Follow these steps to set up a fresh developer machine and continue working on the project.

### 4.1 Prerequisites
* **Node.js `>= 20.9.0`** (required by Next.js `16.4.6`; recommended: Node 20 LTS, 22 LTS, or newer via [`nvm`](https://github.com/nvm-sh/nvm) or [nodejs.org](https://nodejs.org/)).
* **npm** (bundled with Node.js; `package-lock.json` is committed, so prefer `npm` to avoid lockfile drift).
* **Git**
* **Recommended IDE Extensions** (VS Code / Cursor / Antigravity):
  * ESLint (`dbaeumer.vscode-eslint`)
  * Tailwind CSS IntelliSense (`bradlc.vscode-tailwindcss`)
  * TypeScript and JavaScript Language Features (built-in)

Verify your local toolchain:
```bash
node -v   # Must be >= v20.9.0
npm -v
git --version
```

### 4.2 Clone & Install
```bash
git clone https://github.com/Yukanya/C-NG-TH-NG-TIN--I-N-T--HSV-TR--NG.git
cd C-NG-TH-NG-TIN--I-N-T--HSV-TR--NG
npm install
```

### 4.3 Run the Development Server
No database or API keys are required to run the app locally. Start the dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 5. Environment Variables

The application runs **out of the box** without `.env.local` using built-in structured datasets (`src/data/mock-data.ts` & `src/data/about-data.ts`).

Optional environment variables (`.env*` is ignored by `.gitignore`):

```env
# Optional: Enable the EIU prototype for a review build
NEXT_PUBLIC_EIU_REVIEW=1
```

* **`HSV_PREVIEW_CARD_SIGNING_KEY`** — Set a persistent server-only secret in `.env.local` for review cards, generated with `openssl rand -hex 32`. Keep it separate from `HSV_CARD_SIGNING_KEY`, reserved for future official cards. Preview-only signatures replace the previous scheme. Open the profile again for a new QR link. Verification requires review mode or development. Optionally set `HSV_CARD_ORIGIN` to the reachable HTTPS origin without a trailing slash. Development on localhost uses a private LAN address when available.
* **`POST /api/member-card`** is limited to review mode. Signing protects an issued snapshot against edits. The review server relies on simulated membership and points supplied by the browser. Before live issuance, authenticate the member and fetch confirmed enrollment and lifetime points from authoritative storage. Clearing local browser storage removes prototype history.
* **`NEXT_PUBLIC_EIU_REVIEW=1`** — Enable the browser-only prototype in a review build. Development enables it automatically. Use sample data.
* **`VERCEL_OIDC_TOKEN`** *(managed)* — Automatically injected if you link/pull environment settings with the Vercel CLI (`vercel env pull`). Never commit `.env.local` or secrets to Git.

---

## 6. Available Scripts & Verification

Run these commands from the repository root:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server on `http://localhost:3000`. |
| `npm run build` | Build the production bundle (`.next/`). |
| `npm run start` | Serve the production build locally (run `npm run build` first). |
| `npm run lint` | Run ESLint (`eslint-config-next/core-web-vitals` + `typescript`). |
| `npx tsc --noEmit` | Run strict TypeScript type-checking without emitting files. |
| `npm test` | Run the repository's Node.js tests. |

> **Before committing code changes**, run `npx tsc --noEmit`, `npm run lint`, and `npm test`. Check affected pages in the browser when changing UI.

---

## 7. Testing Member and E-Office Accounts

Open `/workspace` or `/portal` and use the sample account picker on the login form. The preset E-Office password is `eoffice-mau`. Pick `ct` for approvals and delegation, `tcxdh` for organization onboarding, and one of the sample unit accounts to check the unit scope. The two sessions are independent. Switching office accounts preserves the prototype data in the same browser.


## 8. Repository Structure

```text
.
├── AGENTS.md                        # Shared entry point for Codex and Antigravity
├── GEMINI_RULES.md                  # Shared HSV EIU business and engineering rules
├── .agents/skills/                  # Repository skills for both agents
├── PRODUCT.md                       # Product scope, personas, constraints & brand commitments
├── DESIGN.md                        # Master design system specification
├── next.config.ts                   # Next.js 16 config (cacheComponents, turbopack, remote image hosts)
├── eslint.config.mjs                # ESLint 9 flat config
├── tsconfig.json                    # TypeScript strict config (@/* -> ./src/*)
├── docs/
│   ├── 01_PRD.md                    # Full Product Requirements Document (Term II, 2026–2028)
│   ├── 02_DESIGN_SYSTEM.md          # Detailed UI patterns, colors, typography & hardening rules
│   ├── 03_DATABASE_SCHEMA.md        # Target Supabase PostgreSQL 15+ schema, enums & relations
│   └── 04_EOFFICE_SPEC.md           # E-Office workflows, roles and data model
├── KNOWLEDGE/                       # Official HSV EIU source documents (.docx, .pdf, .xlsx, .html)
│                                    # (QĐ 41, QĐ 23, QĐ 24, QĐ 28, TB 04, EIU Student Handbook, etc.)
├── graphify-out/                    # Prebuilt knowledge graph of the codebase & specs
├── public/
│   └── images/                      # EIU & HSV logos, SV5T honoree portraits (/images/sv5t/*)
└── src/
    ├── app/
    │   ├── layout.tsx               # Root layout, Google Fonts and skip link
    │   ├── globals.css              # Tailwind v4 theme tokens & motion classes (.eiu-*)
    │   ├── (public)/                # Public portal pages & layout
    │   ├── (student-portal)/portal/ # Student & member portal
    │   ├── (workspace)/workspace/   # Internal E-Office & management workspace
    │   └── api/contests/grade/      # Review-only quiz grading and answer feedback
    ├── components/
    │   ├── portal/                  # Student portal modals & modular tab views
    │   ├── public/                  # PublicPortalShell, PublicNavbar, PublicFooter, SubpageBanner
    │   ├── shared/                  # DeterministicQrCode and public contest system
    │   └── workspace/               # WorkspaceShell & modular E-Office views
    ├── data/
    │   ├── about-data.ts            # HSV Charter, Term II Congress, 25 Branches & 30 Clubs roster
    │   └── mock-data.ts             # Org units, staff, events, docs, email/MSSV decoders
    ├── lib/
    │   ├── domain-utils.ts          # Date/status helpers, CSV defense, GPA & decision normalizers
    │   └── server/quiz-answer-key.ts# Server-only quiz answer bank & explanations
    └── types/
        └── index.ts                 # Shared TypeScript interfaces & enums
```

---

## 9. Domain Rules & Design Standards

Collaborators must preserve the following non-negotiable domain and visual rules:

### 9.1 Core Business & Legal Rules (per `KNOWLEDGE/` & `docs/01_PRD.md`)
* **Email & Student ID Parsing:** Member sign-in uses Google accounts at `@eiu.edu.vn`. E-Office uses separate leadership and unit credentials. Email prefixes encode faculty (`cit`, `bbs`, `set`, `sns`) and cohort (`21`–`26`), and MSSV follows EIU's 10-digit format.
* **Term II Org Structure:** 15 Executive Board members (`BCH`), 5 Inspection Committee members (`BKT`), 3 Specialized Departments (`Văn phòng 206.B06`, `Ban TC-XDH`, `Ban TG-PT` + `Đội CTVXK`), 25 Faculty Branches, and 30 Clubs/Teams/Groups.
* **Volunteer Days & E-Certificates (`28/QĐ-HSV`):**
  * Volunteer-day pre-approval must be submitted **≥ 3 days** before the event.
  * Role multipliers: Organizer Leader = `×3`, Organizer Member = `×2`, Participant/CTV = `×1`; Blood donation = `5 days`.
  * Appendix 1 lists must be sorted **ascending by MSSV**.
  * **7-working-day SLA** from valid list submission to Decision issuance.
  * Appendix 2 E-Certificates display `(Đã ký)` by default (do not insert stamp/signature images without explicit Standing Committee approval flag).
* **Sinh viên 5 Tốt (`41/QĐ-HSV`, 2026 amendment)** — Background policy. The member portal supports personal tracking only.
  * Academic GPA `≥ 3.0/4.0` using credit-weighted `MAX(annual GPA, cumulative GPA)`.
  * Review by the receiving unit, Ban Tổ chức và Xây dựng Hội, Mảng Phong trào and the award council, Top **10%** cap for *SV5T Tiêu biểu Toàn trường*, and Collective SV5T checks (100% registered, ≥ 30% achieved, 0% violations).

### 9.2 Visual System ("70% EIU Academic Heritage × 30% HSV Youth Identity")
* **Colors:** Institutional Navy (`#133F68`, `#02294E`, `#144069`), HSV Blue (`#0054A6`), Digital Cyan (`#00BCFF`), EIU Crimson (`#C10230`), Active Gold (`#FCB900`), Academic Sand (`#A68556`, `#EAE3D2`, `#DED1BE`).
* **Fonts:** `Montserrat` (headings, nav, badges), `Be Vietnam Pro` (body, forms, tables), `Crimson Text` (academic footer, legal doc numbers, 10-digit MSSV, KPIs — replacing monospace).
* **Geometry & Layout:** `0px` (`rounded-none`) for cards, dropdowns, tables, and media frames; `3–4px` (`rounded`) for form inputs; `9999px` (`rounded-full`) for filter pills/tabs. Follow `.agents/rules/ui-layout-standards.md` when editing public news/event cards (e.g., fixed `+1 ĐRL` when training points apply, feathered scrim gradients, WCAG 2.1 AA contrast & `prefers-reduced-motion`).
* **Remote Images:** Any external image hostname added to `NEWS_POSTS` or events must be whitelisted in `images.remotePatterns` inside `next.config.ts`.

---

## 10. Contributor & AI Workflow Guidelines

Mở thư mục gốc của repo và bắt đầu phiên mới trong Codex hoặc Antigravity. Cả hai đọc [AGENTS.md](AGENTS.md), nơi chỉ đến quy tắc nghiệp vụ, PRD, thiết kế, schema, đặc tả E-Office và quy trình kiểm tra. Cập nhật tài liệu gốc tương ứng khi chốt thay đổi cho dự án. Phần hướng dẫn Next.js có đánh dấu riêng trong `AGENTS.md` do `next dev` quản lý.

### Skill và công cụ

| Skill hoặc công cụ | Cách dùng |
| --- | --- |
| [Graphify](.agents/skills/graphify/SKILL.md) | Dùng `/graphify` trong Antigravity hoặc `$graphify` trong Codex. Thêm `query <câu hỏi>` để tra graph sẵn có hoặc `update` để cập nhật phần mã nguồn. Máy mới có thể cài CLI bằng `uv tool install graphifyy`. |
| Impeccable | Dùng chung bộ skill đã cài và [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md). Chạy `<thư-mục-skill>/scripts/impeccable detect <tệp>` từ gốc repo. Codex có thêm [hook Impeccable](.codex/hooks.json) có thể xem và duyệt bằng `/hooks` trong CLI. [Hook Gemini CLI](.gemini/settings.json) dùng cấu hình riêng. |
| `hsv-docs-style` và `pptx-deck-creation` | Dùng bộ soạn thảo trên máy cho văn bản Word hành chính HSV hoặc slide PowerPoint chỉnh sửa được. Bản PowerPoint đăng ký là bản compact có thư mục `references/`. |
| Ponytail | Dùng `/ponytail` hoặc `$ponytail` cho các thay đổi mã nguồn nhỏ, dễ kiểm tra. Antigravity cần `ponytail/SKILL.md` ngay dưới thư mục skill cá nhân, kể cả khi bộ tải về chứa skill trong `ponytail/skills/ponytail/`. |

Các skill cá nhân ở trên dùng bản cài đặt hiện có của Antigravity. Trên máy khác, khi đã có đúng các thư mục nguồn, có thể tạo liên kết cho Codex như sau. Mỗi liên kết trỏ đến cả thư mục skill để giữ script, mẫu và tài liệu tham chiếu đi kèm. Bỏ qua lệnh tương ứng với liên kết đã có.

```bash
mkdir -p "$HOME/.agents/skills"
ln -s "$HOME/.gemini/config/skills/impeccable" "$HOME/.agents/skills/impeccable"
ln -s "$HOME/.gemini/config/skills/hsv-docs-style" "$HOME/.agents/skills/hsv-docs-style"
ln -s "$HOME/.gemini/config/skills/agent-pptify-kit-main/pptx-deck-creation-compact" "$HOME/.agents/skills/pptx-deck-creation"
```

Giữ bộ mẫu văn bản nội bộ và thiết lập tài khoản trên máy. Mỗi agent sử dụng quyền truy cập, plugin và lịch sử hội thoại của phiên riêng. Các phiên ở máy khác cần có bản cài công cụ và quyền truy cập tương ứng.

### Làm việc song song và chuyển giao

1. Giao một agent triển khai và agent còn lại review cùng diff. Khi cả hai cần sửa mã, mở từng agent trong một Git worktree riêng từ cùng commit gốc, mỗi worktree có nhánh riêng.
2. Dùng cùng yêu cầu, tài liệu và tiêu chí nghiệm thu. Ví dụ, với `/su-kien`, đối chiếu quy chuẩn `+1 ĐRL`, mở chi tiết sự kiện và kiểm tra giao diện ở kích thước desktop và mobile.
3. Chuyển giao bằng nhánh hoặc commit và ghi ngắn gọn mục tiêu, tệp đã sửa, quyết định, kết quả kiểm tra và việc còn lại. Lưu các quyết định nghiệp vụ hoặc thiết kế lâu dài vào tài liệu dự án để cả hai phiên sau đọc được.

Tài liệu tham khảo về cách nạp cấu hình và skill của [Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [Codex Skills](https://learn.chatgpt.com/docs/build-skills) và [Antigravity](https://antigravity.google/docs/customization-discovery/).

---

## 11. Team & Credits

* **Unit:** Ban Chấp hành Hội Sinh viên Việt Nam Trường Đại học Quốc tế Miền Đông — Khóa II (Nhiệm kỳ 2026 – 2028)
* **Project Lead & Chief Architect:** Trương Châu Phước Lộc (Chủ tịch Hội Sinh viên Trường)
* **Development Team:** Trương Châu Phước Lộc, Bùi Nhật Linh, Vũ Đức Tùng
* **Faculty Advisor:** Thầy Nguyễn Xuân Cường
