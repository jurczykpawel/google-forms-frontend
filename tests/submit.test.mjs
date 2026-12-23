// Runs app.js on a minimal DOM and compares its POST with the entry.* pairs that
// Google's own page sent for the public long test form (google-*.txt).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

class Element {
  children = []; attrs = {}; listeners = {}; style = {}; value = ''; textContent = '';
  classList = { add() {}, remove() {} };
  constructor(tag) { this.tagName = tag; }
  appendChild(child) { child.parent = this; this.children.push(child); return child; }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  remove() { this.parent.children = this.parent.children.filter((c) => c !== this); }
  focus() { this.focused = true; }
  closest(cls) { return ` ${this.className} `.includes(` ${cls.slice(1)} `) ? this : this.parent.closest(cls); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(selector) {
    const name = selector.match(/name="(.*)"/)?.[1];
    if (!name) return [new Element('div')];
    return this.all().filter((e) => e.name === name && (!selector.endsWith(':checked') || e.checked));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}

function open(fields, sections) {
  const ids = {};
  const sent = [];
  let start;
  const form = new Element('form');
  const context = vm.createContext({
    formConfig: { fields, sections, googleFormUrl: 'https://docs.google.com/forms/d/e/ID/formResponse', messages: { success: {}, error: {} } },
    document: {
      addEventListener: (_, fn) => { start = fn; },
      createElement: (tag) => new Element(tag),
      getElementById: (id) => form.all().find((e) => e.id === id)
        ?? (id.endsWith('_error') ? null : (ids[id] ??= id === 'customForm' ? form : new Element('div'))),
      querySelector: () => new Element('div'),
    },
    CSS: { escape: (s) => s }, URL, URLSearchParams, FormData, console,
    fetch: async (_, options) => { sent.push(options.body); },
  });
  vm.runInContext(read('../site/app.js'), context);
  start();
  form.appendChild(ids.formFields);
  const inputs = (name) => form.querySelectorAll(`[name="${name}"]`);
  return {
    inputs,
    set: (name, value) => { inputs(name)[0].value = value; },
    check: (name, ...values) => inputs(name).forEach((i) => { i.checked = values.includes(String(i.value)); }),
    submit: async () => { await form.listeners.submit({ preventDefault() {}, target: form }); return sent; },
  };
}

const options = (...values) => values.map((value) => ({ value }));
const long = [
  { type: 'text', name: 'entry.138015683', required: true },
  { type: 'textarea', name: 'entry.1845892459' },
  { type: 'radio', name: 'entry.1242160108', options: options('1-2', '3-4') },
  { type: 'checkbox', name: 'entry.757786512', options: options('Cheese', 'Ham', 'Olive') },
  { type: 'select', name: 'entry.1760948513', options: options('', 'Mars') },
  { type: 'linear-scale', name: 'entry.1083108045', min: 0, max: 10 },
  { type: 'time', name: 'entry.2033466367' },
  { type: 'date', name: 'entry.1900862574' },
];

// Our fields only; the recorded date question also asks for a time.
const pairs = (body) => [...new URLSearchParams(body)]
  .filter(([k]) => long.some((f) => k === f.name || k.startsWith(`${f.name}_`)))
  .filter(([k]) => !/^entry\.1900862574_(hour|minute)$/.test(k))
  .map(([k, v]) => `${k}=${v}`).sort();

test('posts the same name-value pairs as Google, answered and left empty', async () => {
  const answers = { 138015683: 'Ala Zażółć', 1845892459: 'linia 1\nlinia 2 & = +', 1760948513: 'Mars', 2033466367: '09:05', 1900862574: '2026-03-05' };
  for (const [recording, given] of [['answered', answers], ['empty', { 138015683: 'x' }]]) {
    const page = open(long);
    for (const [id, value] of Object.entries(given)) page.set(`entry.${id}`, value);
    if (given === answers) {
      page.check('entry.1242160108', '3-4');
      page.check('entry.757786512', 'Cheese', 'Olive');
      page.check('entry.1083108045', '0');
    }
    const [body] = await page.submit();
    assert.ok(body instanceof URLSearchParams, 'urlencoded like Google');
    assert.deepEqual(pairs(body.toString()), pairs(read(`google-${recording}.txt`)));
  }
});

test('linear scale starts at the configured 0 and defaults to 1-5', () => {
  const values = (field) => open([{ type: 'linear-scale', name: 'entry.1', ...field }]).inputs('entry.1').map((i) => i.value);
  assert.deepEqual(values({ min: 0, max: 3 }), [0, 1, 2, 3]);
  assert.deepEqual(values({}), [1, 2, 3, 4, 5]);
});

test('names every section, so that Google keeps the answers from all of them', async () => {
  const sent = async (sections) => (await open([{ type: 'text', name: 'entry.1' }], sections).submit())[0].get('pageHistory');
  assert.equal(await sent(3), '0,1,2');
  assert.equal(await sent(undefined), null);
});

test('required checkbox question without an answer stops sending and says so', async () => {
  const page = open([{ type: 'checkbox', name: 'entry.1', required: true, options: options('pon', 'sr') }]);
  const [first] = page.inputs('entry.1');
  const message = () => first.closest('.form-field').children.filter((e) => e.attrs.role === 'alert');
  assert.equal((await page.submit()).length, 0);
  await page.submit();
  assert.deepEqual(message().map((m) => m.id), [first.attrs['aria-describedby']]);
  assert.equal(first.attrs['aria-invalid'], 'true');
  assert.ok(first.focused);
  page.check('entry.1', 'sr');
  first.parent.parent.listeners.change();
  assert.equal(message().length, 0);
  assert.equal(first.attrs['aria-invalid'], undefined);
  assert.equal((await page.submit()).length, 1);
});

test('package README and download box ask for a trial answer', () => {
  const step = /Wyślij jedną próbną odpowiedź i sprawdź, czy jest w Google Forms/g;
  assert.equal(read('../site/generator.html').match(step)?.length, 2);
});
