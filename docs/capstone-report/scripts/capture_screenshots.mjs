import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve('docs/capstone-report/screenshots');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

fs.mkdirSync(OUT_DIR, { recursive: true });

const results = [];

async function waitReady(page, extraMs = 350) {
  await page.waitForLoadState('domcontentloaded');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  });
  await page.waitForTimeout(extraMs);
}

async function dismissModals(page) {
  for (let i = 0; i < 4; i++) {
    const hasOpen = await page.locator('dialog[open]').count().catch(() => 0);
    if (!hasOpen) break;
    const closeBtn = page.locator('dialog[open] [data-dismiss-dialog], dialog[open] button[aria-label*="Đóng"], dialog[open] button:has-text("Đóng"), dialog[open] button:has-text("Hủy")').first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click().catch(() => {});
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await page.waitForTimeout(220);
  }
}

async function snap(page, filename, opts = {}) {
  const fullPath = path.join(OUT_DIR, filename);
  await page.screenshot({ path: fullPath, fullPage: Boolean(opts.fullPage) });
  const stat = fs.statSync(fullPath);
  const url = page.url();
  results.push({ filename, bytes: stat.size, url, note: opts.note || '' });
  console.log(`Captured ${filename} (${Math.round(stat.size / 1024)} KB) @ ${url}${opts.note ? ' [' + opts.note + ']' : ''}`);
}

async function tryClick(page, selector, timeout = 3000) {
  const loc = page.locator(selector).first();
  if (await loc.isVisible({ timeout }).catch(() => false)) {
    await loc.click();
    await page.waitForTimeout(500);
    return true;
  }
  return false;
}

async function signInMemberDemo(page) {
  await page.goto(`${BASE_URL}/dang-nhap`, { waitUntil: 'domcontentloaded' });
  await waitReady(page, 400);
  const googleBtn = page.locator('button:has-text("Tiếp tục với Google")').first();
  await googleBtn.waitFor({ state: 'visible', timeout: 8000 });
  await googleBtn.click();
  await page.waitForTimeout(350);
  const anBtn = page.locator('dialog[open] button:has-text("Nguyễn Thanh An")').first();
  await anBtn.waitFor({ state: 'visible', timeout: 5000 });
  await anBtn.click();
  await page.waitForFunction(() => window.location.pathname.startsWith('/portal'), null, { timeout: 10000 });
  await waitReady(page, 550);
}

async function signInOffice(page, username) {
  await page.goto(`${BASE_URL}/dang-nhap?loai=e-office`, { waitUntil: 'domcontentloaded' });
  await waitReady(page, 400);
  if (page.url().includes('/workspace')) {
    await tryClick(page, 'button:has-text("Đăng xuất")', 3000);
    await page.goto(`${BASE_URL}/dang-nhap?loai=e-office`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
  }
  const userInput = page.locator('input[name="username"]').first();
  await userInput.waitFor({ state: 'visible', timeout: 8000 });
  await userInput.fill(username);
  await page.locator('input[name="password"]').first().fill('eoffice-mau');
  await page.locator('form[data-office-form] button:has-text("Đăng nhập")').first().click();
  await page.waitForFunction(() => window.location.pathname.startsWith('/workspace'), null, { timeout: 10000 });
  await waitReady(page, 550);
}

async function signOutOffice(page) {
  const logoutBtn = page.locator('button:has-text("Đăng xuất")').first();
  if (await logoutBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    await logoutBtn.click();
    await page.waitForTimeout(400);
  } else {
    await page.evaluate(() => {
      for (const k of Object.keys(sessionStorage)) {
        if (k.toLowerCase().includes('office') || k.toLowerCase().includes('workspace')) {
          sessionStorage.removeItem(k);
        }
      }
    });
  }
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
    locale: 'vi-VN',
  });
  const page = await context.newPage();

  try {
    // =========================================================================
    // BATCH 1: PUBLIC E-PORTAL (S01 - S12)
    // =========================================================================
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 500);
    await snap(page, 'S01_home_hero.png');

    await page.evaluate(() => window.scrollTo(0, 920));
    await page.waitForTimeout(450);
    await snap(page, 'S02_home_bento_news_events.png');

    await page.goto(`${BASE_URL}/gioi-thieu`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S03_about_hsv_eiu.png');

    await page.goto(`${BASE_URL}/hoi-sinh-vien-viet-nam`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S04_hsv_vietnam.png');

    await page.goto(`${BASE_URL}/to-chuc`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S05_organization_directory.png');

    const unitLink = page.locator('a[href^="/to-chuc/"]').first();
    if (await unitLink.isVisible({ timeout: 3000 }).catch(() => false)) {
      await unitLink.click();
      await waitReady(page, 400);
    } else {
      await page.goto(`${BASE_URL}/to-chuc/clb-cong-dong-sinh-vien-5-tot`, { waitUntil: 'domcontentloaded' });
      await waitReady(page, 400);
    }
    await snap(page, 'S06_organization_unit_detail.png');

    await page.goto(`${BASE_URL}/tin-tuc`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S07_news_list.png');

    const newsLink = page.locator('a[href^="/tin-tuc/"]').first();
    if (await newsLink.isVisible({ timeout: 3000 }).catch(() => false)) {
      await newsLink.click();
      await waitReady(page, 400);
    }
    await snap(page, 'S08_news_detail.png');

    await page.goto(`${BASE_URL}/su-kien`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S09_events_catalog.png');

    await page.goto(`${BASE_URL}/cuoc-thi`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S10_contests_catalog.png');

    await page.goto(`${BASE_URL}/van-ban`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S11_documents_repository.png');

    await page.goto(`${BASE_URL}/tra-cuu-gcn?q=${encodeURIComponent('32/QĐ-HSV')}`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 500);
    await page.evaluate(() => window.scrollTo(0, 520));
    await page.waitForTimeout(300);
    await snap(page, 'S12_certificate_lookup_modal.png', { note: 'Appendix 2 E-Certificate preview' });

    // =========================================================================
    // BATCH 2: AUTH & STUDENT MEMBER PORTAL (S13 - S25)
    // =========================================================================
    await page.goto(`${BASE_URL}/dang-nhap`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S13_login_member_tab.png');

    await page.goto(`${BASE_URL}/dang-nhap?loai=e-office`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S14_login_eoffice_tab.png');

    await page.goto(`${BASE_URL}/dang-ky`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S15_register_member.png');

    await page.goto(`${BASE_URL}/dang-nhap`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Quên mật khẩu")');
    await snap(page, 'S16_forgot_password_modal.png', { note: 'Forgot password modal' });
    await dismissModals(page);

    await signInMemberDemo(page);
    await snap(page, 'S17_portal_profile_wall.png');

    await tryClick(page, 'button:has-text("Chỉnh sửa hồ sơ")');
    await snap(page, 'S18_portal_edit_profile_modal.png', { note: 'Edit profile modal' });
    await dismissModals(page);

    await tryClick(page, 'button:has-text("Cài đặt riêng tư")');
    // Enable sharing if button says "Bật chia sẻ"
    const enableShare = page.locator('button:has-text("Bật chia sẻ")').first();
    if (await enableShare.isVisible({ timeout: 1500 }).catch(() => false)) {
      await enableShare.click();
      await page.waitForTimeout(450);
    }
    await snap(page, 'S19_portal_privacy_share_modal.png', { note: 'Privacy & Sharing modal' });
    await dismissModals(page);

    // Digital Member Card modal / verification route
    const roadBtn = page.locator('button:has-text("Thẻ Hội viên"), button:has-text("HSVPoint")').first();
    let cardNote = 'Digital member card';
    if (await roadBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await roadBtn.click();
      await page.waitForTimeout(500);
    }
    // Check if there's an external card verification link rendered inside the modal
    const cardVerifyLink = page.locator('a[href*="/the-hoi-vien/"]').first();
    if (await cardVerifyLink.isVisible({ timeout: 1500 }).catch(() => false)) {
      const href = await cardVerifyLink.getAttribute('href');
      if (href) {
        const cardPage = await context.newPage();
        await cardPage.goto(href.startsWith('http') ? href : `${BASE_URL}${href}`, { waitUntil: 'domcontentloaded' });
        await waitReady(cardPage, 500);
        await snap(cardPage, 'S20_portal_digital_card.png', { note: 'Verified /the-hoi-vien/[token] route' });
        await cardPage.close();
      } else {
        await snap(page, 'S20_portal_digital_card.png', { note: cardNote });
      }
    } else {
      await snap(page, 'S20_portal_digital_card.png', { note: cardNote });
    }
    await dismissModals(page);

    await page.goto(`${BASE_URL}/portal?section=preview`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S21_portal_shared_profile_guest.png');

    await page.goto(`${BASE_URL}/portal?section=units`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S22_portal_units_applications.png');

    await page.goto(`${BASE_URL}/portal?section=activities`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S23_portal_activities_qr_contest.png');

    await page.goto(`${BASE_URL}/portal?section=certificates`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S24_portal_certificates.png');

    await page.goto(`${BASE_URL}/portal?section=sv5t`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Thêm minh chứng")');
    await snap(page, 'S25_portal_sv5t_notebook.png', { note: 'SV5T Notebook + Add Evidence modal' });
    await dismissModals(page);

    // =========================================================================
    // BATCH 3: E-OFFICE LEADERSHIP, OFFICE & PROPAGANDA (S26 - S38)
    // =========================================================================
    await signInOffice(page, 'ct');
    await snap(page, 'S26_eoffice_ct_overview.png');

    await page.goto(`${BASE_URL}/workspace?section=approval`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'main table button, main [role="button"]:has-text("Xem"), main button:has-text("Chi tiết"), main button:has-text("Xử lý")', 2000);
    await snap(page, 'S27_eoffice_ct_approval_queue.png', { note: 'Approval queue' });
    await dismissModals(page);

    await page.goto(`${BASE_URL}/workspace?section=delegation`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S28_eoffice_ct_delegation.png');

    await page.goto(`${BASE_URL}/workspace?section=progress`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S29_eoffice_ct_progress.png');

    await page.goto(`${BASE_URL}/workspace?section=calendar`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button[aria-label*="Thêm lịch"], button:has-text("Thêm lịch")', 2000);
    await snap(page, 'S30_eoffice_calendar_modal.png', { note: 'Work Calendar + Add modal' });
    await dismissModals(page);

    await page.goto(`${BASE_URL}/workspace?section=tasks`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Rà soát các đề nghị"), button:has-text("Thêm đầu việc")', 2000);
    await snap(page, 'S31_eoffice_tasks_kanban_modal.png', { note: 'Tasks Kanban + Detail modal' });
    await dismissModals(page);

    await signOutOffice(page);
    await signInOffice(page, 'vphsv');

    await page.goto(`${BASE_URL}/workspace?section=document`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Tạo mới văn bản")', 2000);
    await snap(page, 'S32_eoffice_vphsv_documents.png', { note: 'Documents + Create modal' });
    await dismissModals(page);

    await page.goto(`${BASE_URL}/workspace?section=assets`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S33_eoffice_vphsv_assets_inventory.png');

    await page.goto(`${BASE_URL}/workspace?section=facility-review`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Mượn loa di động"), button:has-text("Chi tiết")', 2000);
    await snap(page, 'S34_eoffice_vphsv_facility_review.png', { note: 'Facility review + Loan detail modal' });
    await dismissModals(page);

    await signOutOffice(page);
    await signInOffice(page, 'tg_tgpt');

    await page.goto(`${BASE_URL}/workspace?section=news`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S35_eoffice_tg_news_kanban.png');

    await page.goto(`${BASE_URL}/workspace/editor?kind=news`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 500);
    await snap(page, 'S36_eoffice_tg_wysiwyg_editor.png');

    await page.goto(`${BASE_URL}/workspace?section=quick`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S37_eoffice_tg_quick_broadcast.png');

    await page.goto(`${BASE_URL}/workspace?section=consultation`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Tạo phiếu xin ý kiến")', 2000);
    await snap(page, 'S38_eoffice_consultation_modal.png', { note: 'Consultation + Create modal' });
    await dismissModals(page);

    // =========================================================================
    // BATCH 4: MOVEMENT, ORGANIZATION & GRASSROOTS UNITS (S39 - S50)
    // =========================================================================
    await signOutOffice(page);
    await signInOffice(page, 'pt_tgpt');

    await page.goto(`${BASE_URL}/workspace?section=event`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Tập huấn cán bộ Hội")', 2000);
    await snap(page, 'S39_eoffice_pt_events_qr.png', { note: 'Events Kanban + Event detail/QR' });
    await dismissModals(page);

    await page.goto(`${BASE_URL}/workspace?section=certificates`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S40_eoffice_pt_certificates_dossier.png');

    await page.goto(`${BASE_URL}/workspace?section=contest`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S41_eoffice_pt_contests_builder.png');

    await page.goto(`${BASE_URL}/workspace?section=activity-register`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Ghi nhận hoạt động"), button:has-text("Thêm hoạt động")', 2000);
    await snap(page, 'S42_eoffice_pt_activity_register.png', { note: 'Activity register + modal' });
    await dismissModals(page);

    await signOutOffice(page);
    await signInOffice(page, 'tcxdh');

    await page.goto(`${BASE_URL}/workspace?section=organization`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S43_eoffice_tcxdh_units_accounts.png');

    // Open unit detail & Add Personnel MSSV modal
    await tryClick(page, 'button:has-text("Chi hội 25CNTT01")', 2000);
    await tryClick(page, 'button:has-text("Thêm nhân sự")', 2000);
    await snap(page, 'S44_eoffice_tcxdh_unit_roster_modal.png', { note: 'Unit roster + Add Personnel modal' });
    await dismissModals(page);

    await page.goto(`${BASE_URL}/workspace?section=positions`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S45_eoffice_tcxdh_position_reviews.png');

    await page.goto(`${BASE_URL}/workspace?section=reports`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Tạo yêu cầu báo cáo"), button:has-text("Phát yêu cầu")', 2000);
    await snap(page, 'S46_eoffice_tcxdh_report_requests.png', { note: 'Report requests + Create modal' });
    await dismissModals(page);

    await signOutOffice(page);
    await signInOffice(page, 'ch_25cntt01');

    await page.goto(`${BASE_URL}/workspace?section=unit`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S47_eoffice_branch_admissions.png');

    await page.goto(`${BASE_URL}/workspace?section=facilities`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await tryClick(page, 'button:has-text("Mượn tài sản")', 2000);
    await snap(page, 'S48_eoffice_facilities_request.png', { note: 'Facilities + Loan modal' });
    await dismissModals(page);

    await signOutOffice(page);
    await signInOffice(page, 'clb_sv5t');

    await page.goto(`${BASE_URL}/workspace?section=unit`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S49_eoffice_club_recruitment.png');

    await page.goto(`${BASE_URL}/workspace?section=notifications`, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 400);
    await snap(page, 'S50_eoffice_notifications_center.png');

    console.log(`\nSuccessfully captured ${results.length} screenshots.`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
