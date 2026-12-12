// Exercises the end-to-end resident-to-resolution journey.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const testPrefix = `case-story-e2e-${Date.now()}-`;
const testPassword = 'TemporaryJourneyPassword2026!';

test('resident shares one issue and follows it through team resolution', async ({ browser }) => {
  const contexts: BrowserContext[] = [];
  const coordinatorEmail = `${testPrefix}coordinator@example.test`;
  const residentEmail = `${testPrefix}resident@example.test`;
  const responderEmail = `${testPrefix}responder@example.test`;

  try {
    const coordinatorContext = await browser.newContext();
    contexts.push(coordinatorContext);
    const coordinatorPage = await coordinatorContext.newPage();
    await createAccount(coordinatorPage, coordinatorEmail);
    await coordinatorPage.getByLabel('Community name').fill(`Temporary ${testPrefix}`);
    await coordinatorPage.getByRole('button', { name: /Create workspace/ }).click();
    await expect(coordinatorPage.getByRole('heading', { name: 'Community issues' })).toBeVisible();

    const residentInvite = await createInvitation(coordinatorPage, 'resident');
    const responderInvite = await createInvitation(coordinatorPage, 'responder');

    const residentContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    contexts.push(residentContext);
    const residentPage = await residentContext.newPage();
    await installSpeechRecognitionStub(residentPage);
    await createAccount(residentPage, residentEmail);
    await joinCommunity(residentPage, residentInvite, 'resident');
    await residentPage.getByRole('link', { name: 'Profile' }).click();
    await expect(residentPage.getByRole('heading', { name: 'Profile' })).toBeVisible();
    await expect(residentPage.getByText('Resident', { exact: true })).toBeVisible();
    await residentPage.getByRole('link', { name: 'Home' }).click();

    await residentPage.getByRole('button', { name: 'Tell Mitra' }).click();
    await expect(residentPage.getByRole('heading', { name: 'What needs attention?' })).toBeVisible();
    await expect(residentPage.getByRole('link', { name: 'Home' })).toHaveCount(1);
    await expect(residentPage.getByRole('group', { name: 'Choose your language' })).toBeVisible();
    await expect(residentPage.getByRole('group', { name: 'Choose your language' }).getByRole('button')).toHaveCount(2);
    await expect(residentPage.getByRole('button', { name: 'Hinglish' })).toHaveCount(0);
    await expect(residentPage.getByRole('button', { name: /Back to home/ })).toHaveCount(0);
    await residentPage.getByRole('link', { name: 'Home' }).focus();
    await residentPage.keyboard.press('Tab');
    await residentPage.keyboard.press('Tab');
    await residentPage.keyboard.press('Tab');
    await expect(residentPage.getByRole('button', { name: 'Hindi' })).toBeFocused();
    await expect(residentPage.getByRole('button', { name: 'Hindi' })).toHaveCSS('outline-style', 'solid');
    await residentPage.keyboard.press('Tab');
    await expect(residentPage.getByRole('button', { name: 'English' })).toBeFocused();
    await expectNoHorizontalOverflow(residentPage);
    await residentPage.getByRole('button', { name: 'Start speaking' }).click();
    await expect(residentPage.getByRole('button', { name: 'Stop speaking' })).toBeVisible();
    await residentPage.getByRole('button', { name: 'Stop speaking' }).click();
    await expect(residentPage.getByText('Water is leaking near the parking area.')).toBeVisible();

    await residentPage.getByRole('link', { name: 'Home' }).click();
    await expect(residentPage.getByRole('button', { name: 'Continue report' })).toBeVisible();
    await residentPage.getByRole('button', { name: 'Continue report' }).click();
    await expect(residentPage.getByText('Water is leaking near the parking area.')).toBeVisible();
    await residentPage.reload();
    await expect(residentPage.getByText('Water is leaking near the parking area.')).toBeVisible();

    await residentPage.getByRole('button', { name: /Continue to review/ }).click();
    await expect(residentPage.getByRole('heading', { name: 'Review and share' })).toBeVisible();
    await residentPage.reload();
    await expect(residentPage.getByRole('heading', { name: 'Review and share' })).toBeVisible();
    await residentPage.getByRole('link', { name: 'Home' }).click();
    await residentPage.getByRole('button', { name: 'Continue report' }).click();
    await expect(residentPage.getByRole('heading', { name: 'Review and share' })).toBeVisible();

    await residentPage.getByRole('button', { name: 'Back to report' }).click();
    await residentPage.getByRole('button', { name: 'Clear transcript' }).click();
    await expect(residentPage.getByText('Water is leaking near the parking area.')).toHaveCount(0);
    await expect(residentPage.getByRole('status')).toContainText('Transcript cleared');
    await residentPage.getByRole('button', { name: 'Start speaking' }).click();
    await residentPage.getByRole('button', { name: 'Stop speaking' }).click();
    await expect(residentPage.getByText('Water is leaking near the parking area.')).toHaveCount(1);

    await residentPage.getByRole('button', { name: /Continue to review/ }).click();
    await expect(residentPage.getByRole('heading', { name: 'Review and share' })).toBeVisible();
    await expect(residentPage.getByRole('button', { name: 'Back to report' })).toHaveCount(1);
    await expect(residentPage.getByRole('button', { name: '← Back' })).toHaveCount(0);
    await expectNoHorizontalOverflow(residentPage);

    const startedOn = new Date();
    startedOn.setDate(startedOn.getDate() - 2);
    const startedOnValue = [startedOn.getFullYear(), String(startedOn.getMonth() + 1).padStart(2, '0'), String(startedOn.getDate()).padStart(2, '0')].join('-');
    await residentPage.locator('input[type="date"]').fill(startedOnValue);
    await residentPage.getByRole('button', { name: /Share with my community team/ }).click();
    await expect(residentPage.getByRole('heading', { name: 'Water is leaking near the parking area.' })).toBeVisible();
    await expect(residentPage.getByText('⌖ Parking')).toBeVisible();
    await expect(residentPage.getByText(/Problem began \d{1,2} [A-Za-z]{3} \d{4}/)).toBeVisible();
    await expect(residentPage.getByText(/^Reported /)).toBeVisible();
    await expect(residentPage.getByRole('link', { name: 'Home' })).toHaveCount(1);
    await expect(residentPage.getByRole('button', { name: /Your issues|Issue queue/ })).toHaveCount(0);
    await expect(residentPage.getByText('Issue reported')).toBeVisible();
    expect(new URL(residentPage.url()).pathname).toMatch(/^\/issues\/[^/]+$/);

    const responderContext = await browser.newContext();
    contexts.push(responderContext);
    const responderPage = await responderContext.newPage();
    await createAccount(responderPage, responderEmail);
    await joinCommunity(responderPage, responderInvite, 'responder');

    await coordinatorPage.reload();
    await expect(coordinatorPage.getByRole('group', { name: 'Filter issues' })).toBeVisible();
    await expect(coordinatorPage.getByRole('list')).toBeVisible();
    const search = coordinatorPage.getByRole('searchbox', { name: 'Search issues' });
    await search.fill('parking');
    await expect(coordinatorPage.getByRole('button', { name: /Water is leaking/ })).toHaveCount(1);
    await search.fill('no matching report');
    await expect(coordinatorPage.getByText('No issues match your search.')).toBeVisible();
    await search.fill('');
    await coordinatorPage.getByRole('combobox', { name: 'Filter by status' }).selectOption('submitted');
    await expect(coordinatorPage.getByRole('button', { name: /Water is leaking/ })).toHaveCount(1);
    await coordinatorPage.getByRole('button', { name: /Water is leaking/ }).press('Enter');
    await expect(coordinatorPage.getByText('⌖ Parking')).toBeVisible();
    await expect(coordinatorPage.getByText(/Problem began \d{1,2} [A-Za-z]{3} \d{4}/)).toBeVisible();
    await expect(coordinatorPage.getByText(/^Reported /)).toBeVisible();
    await expect(coordinatorPage.getByRole('list', { name: 'Issue updates' })).toBeVisible();
    await expect(coordinatorPage.getByRole('link', { name: 'Home' })).toHaveCount(1);
    const responderSelect = coordinatorPage.getByLabel('Assign to');
    await responderSelect.selectOption({ label: `${responderEmail} · Any work, 0 open` });
    await expect(coordinatorPage.getByText(`Assigned to ${responderEmail}`)).toBeVisible();

    const coordinatorUpdate = coordinatorPage.getByLabel('Update for resident');
    await coordinatorUpdate.focus();
    await coordinatorUpdate.fill('We will inspect the parking area shortly.');
    await coordinatorUpdate.press('Tab');
    await expect(coordinatorPage.getByRole('button', { name: 'Acknowledge issue' })).toBeFocused();
    await coordinatorPage.keyboard.press('Enter');
    await expect(coordinatorPage.getByText('Acknowledged', { exact: true }).first()).toBeVisible();
    await expect(coordinatorUpdate).toHaveValue('');
    await coordinatorUpdate.fill('Our maintenance team is on-site and inspecting.');
    await coordinatorUpdate.press('Tab');
    await expect(coordinatorPage.getByRole('button', { name: 'Start work' })).toBeFocused();
    await coordinatorPage.keyboard.press('Enter');
    await expect(coordinatorPage.getByText('In progress', { exact: true }).first()).toBeVisible();
    await coordinatorUpdate.fill('A spare pump is on the way.');
    await coordinatorPage.getByRole('button', { name: 'Post update' }).click();
    await expect(coordinatorPage.getByText('A spare pump is on the way.')).toBeVisible();

    // The resident page stays open and must catch up without a reload.
    await expect(residentPage.getByText('A spare pump is on the way.')).toBeVisible({ timeout: 15_000 });
    await coordinatorUpdate.fill('Which pillar is the leak near?');
    await coordinatorPage.getByRole('button', { name: 'Ask resident for details' }).click();
    await expect(residentPage.getByRole('heading', { name: 'Your team has a question' })).toBeVisible({ timeout: 15_000 });
    await residentPage.getByLabel('Your reply').fill('Near pillar seven.');
    await residentPage.getByRole('button', { name: 'Send reply' }).click();
    await expect(coordinatorPage.getByText('Near pillar seven.')).toBeVisible({ timeout: 15_000 });
    await expect(coordinatorPage.getByRole('button', { name: 'Post update' })).toBeVisible();

    await responderPage.goto('/issues');
    await responderPage.getByRole('link', { name: 'Profile' }).click();
    await expect(responderPage.getByText('Responder', { exact: true })).toBeVisible();
    await responderPage.getByRole('link', { name: 'Home' }).click();
    await responderPage.getByRole('button', { name: /Water is leaking/ }).press('Enter');
    await expect(responderPage.getByRole('link', { name: 'Home' })).toHaveCount(1);
    await expect(responderPage.getByRole('button', { name: /Your issues|Issue queue/ })).toHaveCount(0);
    await expect(responderPage.getByText('⌖ Parking')).toBeVisible();
    const responderUpdate = responderPage.getByLabel('Update for resident');
    await responderUpdate.focus();
    await responderUpdate.fill('Pump replaced. Monitoring for 30 minutes.');
    await responderUpdate.press('Tab');
    await expect(responderPage.getByRole('button', { name: 'Post update' })).toBeFocused();
    await responderPage.keyboard.press('Enter');
    await expect(responderPage.getByText('Pump replaced. Monitoring for 30 minutes.')).toBeVisible();
    await expect(responderUpdate).toHaveValue('');
    await responderUpdate.fill('Leak stopped. Area dry and clear.');
    await responderUpdate.press('Tab');
    await responderPage.keyboard.press('Tab');
    await expect(responderPage.getByRole('button', { name: 'Mark resolved' })).toBeFocused();
    await responderPage.keyboard.press('Enter');
    await expect(responderPage.getByText('Resolved', { exact: true }).first()).toBeVisible();

    await residentPage.goto('/issues');
    await residentPage.getByRole('button', { name: /Water is leaking/ }).click();
    await expect(residentPage.getByRole('link', { name: 'Home' })).toHaveCount(1);
    await expect(residentPage.getByRole('button', { name: /Your issues|Issue queue/ })).toHaveCount(0);
    await expect(residentPage.getByText('Our maintenance team is on-site and inspecting.')).toBeVisible();
    await expect(residentPage.getByRole('list', { name: 'Issue updates' })).toBeVisible();
    await expect(residentPage.getByText('Private to your team and you')).toHaveCount(1);
    await expect(residentPage.getByText('Only your coordinator and assigned team can see this report.')).toHaveCount(0);
    await expect(residentPage.getByText('Pump replaced. Monitoring for 30 minutes.')).toBeVisible();
    await expect(residentPage.getByText('Leak stopped. Area dry and clear.')).toBeVisible();
    await expect(residentPage.getByText('Responder marked this resolved')).toBeVisible();
    await expect(residentPage.getByText('⌖ Parking')).toBeVisible();

    await residentPage.getByLabel('What is still wrong?').fill('Water is leaking again.');
    await residentPage.getByRole('button', { name: 'Reopen issue' }).click();
    await expect(residentPage.getByText('Resident reopened this issue')).toBeVisible();
    await expect(responderPage.getByText('Water is leaking again.')).toBeVisible({ timeout: 15_000 });

    await residentPage.goto('/issues/unavailable');
    await expect(residentPage.getByRole('heading', { name: 'Issue not available' })).toBeVisible();
    await expect(residentPage.getByRole('link', { name: 'Home' })).toHaveCount(1);
    await expect(residentPage.getByRole('button', { name: 'Back to your issues' })).toHaveCount(0);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    cleanTestData();
  }
});

test('an emergency is raised and a matching report joins it', async ({ browser }) => {
  const contexts: BrowserContext[] = [];
  const openPage = async (transcript?: string) => {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    if (transcript) await installSpeechRecognitionStub(page, transcript);
    return page;
  };
  const report = async (page: Page) => {
    await page.getByRole('button', { name: 'Tell Mitra' }).click();
    await page.getByRole('button', { name: 'Start speaking' }).click();
    await page.getByRole('button', { name: 'Stop speaking' }).click();
    await page.getByRole('button', { name: /Continue to review/ }).click();
  };

  try {
    const coordinatorPage = await openPage();
    await createAccount(coordinatorPage, `${testPrefix}triage-coordinator@example.test`);
    await coordinatorPage.getByLabel('Community name').fill(`Temporary ${testPrefix} triage`);
    await coordinatorPage.getByRole('button', { name: /Create workspace/ }).click();
    const firstInvite = await createInvitation(coordinatorPage, 'resident');
    const secondInvite = await createInvitation(coordinatorPage, 'resident');
    const unclearInvite = await createInvitation(coordinatorPage, 'resident');
    await coordinatorPage.getByLabel('Responder’s work').selectOption('lift_maintenance');
    const responderInvite = await createInvitation(coordinatorPage, 'responder');

    const responderPage = await openPage();
    const responderEmail = `${testPrefix}lift-responder@example.test`;
    await createAccount(responderPage, responderEmail);
    await joinCommunity(responderPage, responderInvite, 'responder');

    const firstPage = await openPage('B block ki lift band hai');
    await createAccount(firstPage, `${testPrefix}first@example.test`);
    await joinCommunity(firstPage, firstInvite, 'resident');
    await report(firstPage);
    await expect(firstPage.getByLabel('Where is it?')).toHaveValue('B Block');
    await expect(firstPage.getByLabel('Issue type')).toHaveValue('lift_maintenance');
    await firstPage.getByRole('button', { name: /Share with my community team/ }).click();
    await expect(firstPage.getByText('Urgent', { exact: true })).toBeVisible();

    const secondPage = await openPage('बी ब्लॉक की लिफ्ट में कोई फंसा है');
    await createAccount(secondPage, `${testPrefix}second@example.test`);
    await joinCommunity(secondPage, secondInvite, 'resident');
    await report(secondPage);
    await expect(secondPage.getByText('Someone may be trapped in a lift')).toBeVisible();
    await expect(secondPage.getByRole('link', { name: '112' })).toBeVisible();
    await expect(secondPage.getByRole('heading', { name: 'Is this the same problem?' })).toBeVisible();
    await secondPage.getByRole('button', { name: 'Yes, add my report to it' }).click();
    await expect(secondPage.getByText('Reported by 2 residents')).toBeVisible();

    await expect(coordinatorPage.getByRole('button', { name: /lift band hai/ })).toHaveCount(1, { timeout: 15_000 });
    await expect(coordinatorPage.getByText('Emergency', { exact: true })).toBeVisible({ timeout: 15_000 });
    await coordinatorPage.getByRole('button', { name: /lift band hai/ }).click();
    await coordinatorPage.getByRole('button', { name: 'Assign best match' }).click();
    await expect(coordinatorPage.getByText(`Assigned to ${responderEmail}`)).toBeVisible();

    const unclearPage = await openPage('asdf asdf');
    await createAccount(unclearPage, `${testPrefix}unclear@example.test`);
    await joinCommunity(unclearPage, unclearInvite, 'resident');
    await report(unclearPage);
    await expect(unclearPage.getByRole('alert')).toContainText('I didn’t understand that');
    await expect(unclearPage.getByRole('button', { name: 'Start speaking' })).toBeVisible();
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    cleanTestData();
  }
});

async function createAccount(page: Page, email: string) {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A simpler way to resolve community issues.' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Mitra, your community helper' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.getByRole('link', { name: 'Get started' }).click();
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(testPassword);
  await page.getByRole('button', { name: /Create account/ }).last().click();
  await expect(page.getByRole('heading', { name: 'Choose your community' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Choose a community action' })).toBeVisible();
}

async function createInvitation(page: Page, role: 'resident' | 'responder') {
  const menu = page.locator('details');
  if (await menu.getAttribute('open') === null) {
    await page.getByText('Invite members', { exact: true }).click();
  }
  await page.getByRole('button', { name: `Invite ${role}` }).click();
  const notice = page.getByRole('status');
  await expect(notice).toContainText('Invite code:');
  const text = await notice.innerText();
  const code = text.match(/Invite code:\s*([A-Za-z0-9_-]+)/)?.[1];
  expect(code).toBeTruthy();
  return code!;
}

async function joinCommunity(page: Page, code: string, role: 'resident' | 'responder') {
  await page.getByRole('button', { name: 'Join' }).click();
  await page.getByLabel('Invitation code').fill(code);
  await page.getByRole('button', { name: 'Preview invitation' }).click();
  await expect(page.getByText(new RegExp(`join as a ${role}`))).toBeVisible();
  await page.getByRole('button', { name: /Accept invitation/ }).click();
  await expect(page.getByRole('heading', { name: role === 'resident' ? 'What needs attention?' : 'Assigned issues' })).toBeVisible();
}

async function installSpeechRecognitionStub(page: Page, transcript = 'Water is leaking near the parking area.') {
  await page.addInitScript((spokenText: string) => {
    class TestSpeechRecognition {
      lang = '';
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;

      start() {}

      stop() {
        this.onresult?.({ results: [[{ transcript: spokenText.split(' ').slice(0, 3).join(' ') }]] });
        this.onresult?.({ results: [[{ transcript: spokenText }]] });
        this.onend?.();
      }

      abort() {
        this.onend?.();
      }
    }

    Object.defineProperty(window, 'SpeechRecognition', { value: TestSpeechRecognition });
  }, transcript);
}

async function expectNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(hasOverflow).toBe(false);
}

function cleanTestData() {
  const emailPattern = `${testPrefix}%`;
  const sql = `
    BEGIN;
    DELETE FROM issue_events e USING issues i, communities c, users u
      WHERE e.issue_id=i.id AND i.community_id=c.id AND c.creator_user_id=u.id AND u.email LIKE '${emailPattern}';
    DELETE FROM issues i USING communities c, users u
      WHERE i.community_id=c.id AND c.creator_user_id=u.id AND u.email LIKE '${emailPattern}';
    DELETE FROM invitations i USING communities c, users u
      WHERE i.community_id=c.id AND c.creator_user_id=u.id AND u.email LIKE '${emailPattern}';
    DELETE FROM memberships m USING communities c, users u
      WHERE m.community_id=c.id AND c.creator_user_id=u.id AND u.email LIKE '${emailPattern}';
    DELETE FROM communities c USING users u
      WHERE c.creator_user_id=u.id AND u.email LIKE '${emailPattern}';
    DELETE FROM users WHERE email LIKE '${emailPattern}';
    COMMIT;
  `;

  execFileSync('docker', [
    'compose', '-f', 'docker-compose.yml', 'exec', '-T', 'db', 'psql',
    '-U', 'case_story', '-d', 'case_story', '-v', 'ON_ERROR_STOP=1', '-c', sql,
  ], { cwd: repositoryRoot, stdio: 'pipe' });
}
