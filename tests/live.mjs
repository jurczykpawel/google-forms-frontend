// The whole customer path against real Google Forms: scan our public test form, build the package page, fill it in, send it, and
// read Google's own answer. Fails when Google changes its page data or refuses the answer (the page itself cannot see that).
// usage: npm run test:live   (every run adds one answer to the test form)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScPyGEc1rj74R4b5m38OSrD3L9lweXZSOorHDiLXD7OeksTvA/viewform';
const site = new URL('../site/', import.meta.url);
const read = (name) => readFileSync(new URL(name, site), 'utf8');
const ANSWERS = { textarea: 'linia 1\nZażółć & gęślą = +', date: '2026-03-05', time: '09:05' };

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ locale: 'pl-PL' });

  const generator = await context.newPage();
  await generator.route('**/*', (route) => route.request().url() === 'https://generator.test/'
    ? route.fulfill({ contentType: 'text/html', body: read('generator.html') }) : route.abort());
  await generator.goto('https://generator.test/', { waitUntil: 'domcontentloaded' });
  const snippet = await generator.evaluate((url) => { generateBookmarkletCode(url); return document.getElementById('codeBox').textContent; }, FORM);

  const google = await context.newPage();
  google.on('dialog', (dialog) => dialog.accept());
  await google.goto(FORM, { waitUntil: 'domcontentloaded' });
  await google.evaluate(() => { document.execCommand = () => { window.copied = document.activeElement.value; return true; }; });
  await google.evaluate(snippet);
  const config = await google.evaluate(() => window.copied);
  assert.match(config ?? '', /^const formConfig = /, 'the scanner copied a config');

  const packed = read('generator.html').match(/zip\.file\('index\.html', `([\s\S]*?)`\);/)[1];
  const body = packed.slice(packed.indexOf('<body>') + 6, packed.indexOf('<script')).replace(/\$\{[^\n]*?\}(?=<)/g, '');
  const page = await context.newPage();
  await page.route('https://package.test/', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: `<!DOCTYPE html><body>${body}<script>${config}</script><script>${read('app.js')}</script></body>`,
  }));
  await page.goto('https://package.test/');
  const fields = await page.evaluate(() => formConfig.fields);
  const types = [...new Set(fields.map((field) => field.type))].sort();
  assert.deepEqual(types, ['checkbox', 'date', 'linear-scale', 'radio', 'select', 'text', 'textarea', 'time'], 'every question type found');

  for (const { type, name } of fields) {
    const inputs = page.locator(`[name="${name}"]`);
    if (type === 'checkbox') for (const i of [0, 1]) await inputs.nth(i).check();
    else if (type === 'radio') await inputs.first().check();
    else if (type === 'linear-scale') await inputs.first().evaluate((input) => { input.checked = true; });
    else if (type === 'select') await inputs.selectOption({ index: 1 });
    else await inputs.fill(ANSWERS[type] ?? `test ${new Date().toISOString()}`);
  }
  // The browser hides Google's answer from every page (no-cors), so the test forwards the page's own request and reads the reply.
  const answer = new Promise((resolve) => page.route('**/formResponse', async (route) => {
    const request = route.request();
    const send = async (data) => {
      const reply = await context.request.post(request.url(), { headers: { 'content-type': request.headers()['content-type'], 'accept-language': 'pl' }, data });
      return { status: reply.status(), saved: /Twoja odpowiedź została zapisana|Your response has been recorded/.test(await reply.text()) };
    };
    const required = fields.findLast((field) => field.required).name;
    const incomplete = new URLSearchParams(request.postData());
    incomplete.delete(required);
    resolve({ incomplete: await send(incomplete.toString()), complete: await send(request.postData()) });
    await route.fulfill({ status: 200, body: '' });
  }));
  await page.click('#submitBtn');
  const { incomplete, complete } = await answer;
  // The last required question is in section 2: a refusal without it proves that Google reads that section.
  assert.equal(incomplete.saved, false, 'Google reads the answers from section 2');
  assert.deepEqual(complete, { status: 200, saved: true }, 'Google saves the complete answer');
  console.log(`ok: ${fields.length} questions scanned, answer accepted by Google`);
} finally {
  await browser.close();
}
