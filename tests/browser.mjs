// Run against npm run dev. Install Chromium with `npx playwright install chromium`,
// or set CHROMIUM_PATH to an installed Chromium executable.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const failures = [];
page.on('pageerror', (error) => failures.push(error.message));
const url = process.env.TEST_URL ?? 'http://127.0.0.1:5173';
const key = 'webcheckin-portal-v2';
const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
const write = async (state, path = '/app/form') => {
  await page.evaluate(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), { key, state });
  await page.goto(url + path);
};
try {
  await page.goto(url);
  await page.waitForFunction((key) => localStorage.getItem(key), key);
  const original = await read(); original.loggedIn = true;
  const legacy = { ...original, form: original.forms[0] }; delete legacy.forms; delete legacy.defaultFormId;
  await write(legacy);
  await page.getByRole('heading', { name: 'Form builder', exact: true }).waitFor();
  const migrated = await read();
  assert.equal(migrated.forms.length, 1); assert.equal(migrated.bookings.length, original.bookings.length);
  assert.deepEqual(migrated.forms[0].fields, legacy.form.fields);
  await page.getByRole('radio', { name: 'Selected properties', exact: true }).check();
  await page.getByRole('button', { name: 'Save form', exact: true }).click();
  await page.getByRole('button', { name: 'New form', exact: true }).click();
  await page.getByLabel('Form name', { exact: false }).fill('Cedar custom form');
  await page.getByLabel('Headline', { exact: true }).fill('Welcome to Cedar');
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: 'Save form', exact: true }).click();
  let s = await read(); assert.equal(s.forms.length, 2); assert.equal(s.forms[1].propertyIds.length, 1);
  const assignedId = s.forms[1].propertyIds[0];
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await page.getByRole('radio', { name: /All properties/ }).check();
  await page.getByRole('button', { name: 'Save form', exact: true }).click();
  assert.match(await page.getByRole('alert').innerText(), /already assigned/);
  assert.equal((await read()).forms.length, 2);
  await page.getByRole('radio', { name: 'Selected properties', exact: true }).check();
  await page.getByRole('button', { name: 'Save form', exact: true }).click();
  s = await read(); assert.equal(s.forms.length, 3); assert.deepEqual(s.forms[2].propertyIds, []);
  await page.getByRole('button', { name: 'Make default', exact: true }).click();
  assert.equal((await read()).defaultFormId, s.forms[2].id);
  await page.getByRole('button', { name: 'Delete form', exact: true }).click();
  assert.match(await page.getByRole('alert').innerText(), /default/);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: '/tmp/mehmaaan-form-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ path: '/tmp/mehmaaan-form-desktop.png', fullPage: true });
  s = await read();
  // Exercise actual guest controls with a small representative form, including
  // rules and a lead-only field; the builder's full original field list was retained above.
  const form = s.forms.find((f) => f.propertyIds.includes(assignedId));
  form.fields = [
    { id: 'custom', label: 'Cedar question', type: 'text', section: 'personal', required: true, forRole: 'all' },
    { id: 'lead', label: 'Lead question', type: 'text', section: 'personal', required: false, forRole: 'lead' },
    { id: 'rules', label: 'House rules', type: 'rules', section: 'rules', required: true, forRole: 'all', rules: ['Form default rule'] },
  ];
  s.properties.find((p) => p.id === assignedId).houseRules = ['Cedar property override'];
  const booking = s.bookings.find((b) => b.propertyId === assignedId);
  booking.status = 'invited'; booking.guests = [{ ...booking.guests[0], status: 'invited', answers: {}, role: 'lead' }];
  await write(s, `/checkin/${booking.checkinToken}`);
  await page.getByRole('heading', { name: 'Welcome to Cedar' }).waitFor();
  await page.getByRole('button', { name: /start|next|continue/i }).last().click();
  await page.getByRole('button', { name: /next|continue/i }).last().click();
  assert.match(await page.locator('body').innerText(), /This is required/);
  await page.getByLabel(/Cedar question/).fill('Answer saved');
  await page.getByRole('button', { name: /next|continue/i }).last().click();
  assert.match(await page.locator('body').innerText(), /Cedar property override/);
  assert.equal(await page.getByText('Form default rule', { exact: true }).count(), 0);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /next|continue/i }).last().click();
  await page.getByRole('button', { name: /next|continue/i }).last().click();
  await page.getByRole('button', { name: /submit/i }).click();
  await page.getByRole('heading', { name: /Sent to/ }).waitFor();
  const submitted = await read();
  const guest = submitted.bookings.find((b) => b.id === booking.id).guests[0];
  assert.equal(guest.answers.custom, 'Answer saved'); assert.equal(guest.formId, form.id);
  await write(submitted, `/app/bookings/${booking.id}`);
  assert.match(await page.locator('body').innerText(), /Cedar question/);
  await page.goto(url + '/checkin/invalid-token');
  await page.getByRole('heading', { name: 'This link does not match a stay' }).waitFor();
  submitted.forms = []; submitted.defaultFormId = null;
  await write(submitted, `/checkin/${booking.checkinToken}`);
  await page.getByRole('heading', { name: 'Check-in form unavailable' }).waitFor();
  assert.deepEqual(failures, []);
  console.log('Browser checks passed: legacy hydration, create/save/duplicate, overlap rejection, default/deletion guards, mobile overflow, guest validation/rules/submission, host review, invalid-token and no-form states.');
} finally { await browser.close(); }
