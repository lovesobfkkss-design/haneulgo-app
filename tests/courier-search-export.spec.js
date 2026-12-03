const { test, expect } = require('@playwright/test');

// 메인 '전체 학생' 표에서 검색한 학생만 택배 업로드 엑셀로 내보내기
const SESSION = { year: 2026, semester: '2', examType: 'final', key: '2026-2-final' };
const ADDR = { name: '', phone: '', zip: '22382', addr: '인천 중구 영종대로277번길 1', addr2: '101호', memo: '' };

test('courier upload excel can export only the searched students', async ({ page }) => {
  await page.route('**/firebasejs/**', route => route.abort());
  const students = [
    { id: 's1', grade: 1, num: 1, name: '가과학', class: '1반', subjects: ['과학'], parentPhone: '010-1111-1111', deliveryType: '택배', shipAddress: ADDR },
    { id: 's2', grade: 1, num: 2, name: '나영어', class: '1반', subjects: ['영어'], parentPhone: '010-2222-2222', deliveryType: '택배', shipAddress: ADDR },
    { id: 's3', grade: 1, num: 3, name: '다과학', class: '2반', subjects: ['영어', '과학'], parentPhone: '010-3333-3333', deliveryType: '택배', shipAddress: ADDR },
    { id: 's4', grade: 1, num: 4, name: '라과학', class: '2반', subjects: ['과학'], parentPhone: '010-4444-4444', deliveryType: '픽업' }
  ];
  await page.addInitScript(({ session, students }) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    localStorage.setItem('examSessionIndex', JSON.stringify([session]));
    localStorage.setItem('selectedExamSession', JSON.stringify(session));
    localStorage.setItem('adminModeEnabled', 'true');
    localStorage.setItem(`studentsData:${session.key}`, JSON.stringify(students));
  }, { session: SESSION, students });
  await page.goto('file://' + __dirname + '/../index.html');
  await page.evaluate(() => switchTab(8));

  // 검색 없이 열면 전체(택배 3명), 체크 꺼짐
  await page.locator('#mainActions button:has-text("택배 업로드 엑셀")').click();
  await expect(page.locator('#courierOnlyShown')).not.toBeChecked();
  await expect(page.locator('#courierExportInfo')).toContainText('3명');
  await page.locator('#courierExportModal .close-btn').click();

  // '과학' 검색 → 체크 켜짐, 택배인 과학 학생 2명만
  await page.locator('#mainSearch').fill('과학');
  await page.locator('#mainActions button:has-text("택배 업로드 엑셀")').click();
  await expect(page.locator('#courierOnlyShown')).toBeChecked();
  await expect(page.locator('#courierExportInfo')).toContainText('2명');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#courierExportForm button[type=submit]').click()]);
  expect(dl.suggestedFilename()).toMatch(/^로지아이_택배업로드_선택_\d{8}_2명\.xlsx$/);

  // 체크를 끄면 다시 전체
  await page.locator('#mainActions button:has-text("택배 업로드 엑셀")').click();
  await page.locator('#courierOnlyShown').uncheck();
  await expect(page.locator('#courierExportInfo')).toContainText('3명');
});
