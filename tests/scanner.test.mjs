// Runs the real console snippet built by generator.html against recorded
// FB_PUBLIC_LOAD_DATA_ payloads of two public test forms, then feeds the copied
// config to the generator's own parseConfig. Kept outside the deployed folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = [...read('../site/generator.html').matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
const load = (name) => JSON.parse(read(`form-${name}.json`));

function generator() {
  const elements = {};
  const element = () => ({ value: '', textContent: '', classList: { add() {}, remove() {} }, scrollIntoView() {} });
  const document = {
    getElementById: (id) => (elements[id] ??= element()),
    createElement: element,
    head: { appendChild() {} },
  };
  const context = vm.createContext({ document, URL, location: { hostname: 'localhost' } });
  vm.runInContext(page, context);
  return { context, elements };
}

function scan(data) {
  const { context, elements } = generator();
  context.generateBookmarkletCode('https://docs.google.com/forms/d/e/ID/viewform');
  const out = { alert: '', copied: '' };
  let textarea;
  vm.runInNewContext(elements.codeBox.textContent, {
    window: { FB_PUBLIC_LOAD_DATA_: data },
    console: { log() {}, warn() {} },
    alert: (message) => { out.alert = message; },
    document: {
      querySelector: () => ({ action: 'https://docs.google.com/forms/d/e/ID/formResponse' }),
      createElement: () => (textarea = { select() {} }),
      body: { appendChild() {}, removeChild() {} },
      execCommand: () => { out.copied = textarea.value; },
    },
  });
  if (!out.copied) return out;
  elements.configPaste = { value: out.copied };
  context.parseConfig();
  out.config = JSON.parse(out.copied.replace(/^const formConfig = |;$/g, ''));
  out.accepted = JSON.parse(vm.runInContext('JSON.stringify(parsedConfig)', context)).fields;
  return out;
}

test('short form: title, single choice with options, required flag', () => {
  const { config, accepted } = scan(load('short'));
  assert.equal(config.title, 'Test Form');
  assert.equal(config.description, 'Just testing google forms');
  assert.deepEqual(accepted, [{
    type: 'radio', label: 'Cats or dogs', name: 'entry.184330046', required: true,
    options: [{ value: 'Cats', label: 'Cats' }, { value: 'Dogs', label: 'Dogs' }],
  }]);
});

test('long form: every supported type survives parseConfig', () => {
  const { config, accepted } = scan(load('long'));
  assert.equal(config.title, 'Test Form (7/12/2018)');
  assert.equal(accepted.length, config.fields.length);
  assert.deepEqual(accepted.map((f) => [f.type, f.name, f.required]), [
    ['text', 'entry.138015683', true],
    ['textarea', 'entry.1845892459', false],
    ['radio', 'entry.1242160108', false],
    ['checkbox', 'entry.757786512', false],
    ['select', 'entry.1760948513', false],
    ['linear-scale', 'entry.1083108045', false],
    ['time', 'entry.2033466367', false],
  ]);
  const scale = accepted.find((f) => f.type === 'linear-scale');
  assert.deepEqual([scale.min, scale.max, scale.minLabel, scale.maxLabel], [0, 10, 'Not well', 'Well']);
  const select = accepted.find((f) => f.type === 'select');
  assert.deepEqual(select.options.slice(0, 2), [{ value: '', label: 'Wybierz...' }, { value: 'Mercury', label: 'Mercury' }]);
});

test('unsupported questions are named', () => {
  const { alert } = scan(load('long'));
  for (const title of [
    'Rank the following colors', 'On what days of the week', 'What is your favorite day of the year?',
    'On what date and time (UTC)', 'How long do you usually spend in the shower?',
  ]) assert.ok(alert.includes(title), title);
});

test('config carries the messages app.js shows after sending', () => {
  const { messages } = scan(load('short')).config;
  assert.ok(messages.success.title && messages.success.description);
  assert.ok(messages.error.title && messages.error.description);
});

// Neither recorded form has these, so the recorded items are altered by hand.
test('date with a year, e-mail validation and e-mail collection', () => {
  const data = load('long');
  data[1][1][0][4][0][4] = [[2, 102, []]];
  data[1][1][8][4][0][7] = [0, 1];
  data[1][10][6] = 3;
  const { config, alert } = scan(data);
  assert.equal(config.fields[0].type, 'email');
  assert.ok(config.fields.some((f) => f.type === 'date' && f.name === 'entry.15371350'));
  assert.ok(alert.includes('Adres e-mail respondenta'));
});

test('sections are counted, a form without them has no such setting', () => {
  const data = load('short');
  assert.equal('sections' in scan(data).config, false);
  data[1][1].push([1, 'Część 2', null, 8], [2, 'Część 3', null, 8]);
  assert.equal(scan(data).config.sections, 3);
});

test('page without form data says so and copies nothing', () => {
  const { alert, copied } = scan(undefined);
  assert.equal(copied, '');
  assert.match(alert, /viewform/);
});
