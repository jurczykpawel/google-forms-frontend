// The e-mail step feeds our mailing list, so it exists on our domain only. Any other copy goes straight to the download.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const page = readFileSync(new URL('../site/generator.html', import.meta.url), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const config = { fields: [{ type: 'text', name: 'entry.1', label: 'Imię' }] };

// Loads the generator under a host name, pastes a config, and reports the visible steps and the scripts the page added.
function paste(hostname) {
  const hidden = new Set(['step4', 'step5', 'step6']);
  const elements = {};
  const scripts = [];
  const context = vm.createContext({
    URL,
    location: { hostname },
    document: {
      getElementById: (id) => (elements[id] ??= { value: '', scrollIntoView() {}, classList: { add: () => hidden.add(id), remove: () => hidden.delete(id) } }),
      createElement: () => ({}),
      head: { appendChild: (script) => scripts.push(script.src) },
    },
  });
  vm.runInContext(page, context);
  context.document.getElementById('configPaste').value = JSON.stringify(config);
  context.parseConfig();
  return { visible: ['step5', 'step6'].filter((id) => !hidden.has(id)), scripts };
}

test('our domain asks for an e-mail before the download', () => {
  assert.deepEqual(paste('forms.techskills.academy'), { visible: ['step5'], scripts: ['/altcha.umd.js'] });
});

test('any other address offers the download at once and loads no captcha', () => {
  for (const host of ['example.com', 'localhost', 'forms.techskills.academy.example.com']) {
    assert.deepEqual(paste(host), { visible: ['step6'], scripts: [] }, host);
  }
});
