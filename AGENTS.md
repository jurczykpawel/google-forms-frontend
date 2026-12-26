# Google Forms Frontend

A static page on top of a Google Form, plus a generator that builds it. Live at https://forms.techskills.academy (Cloudflare Pages, project `forms-techskills-academy`).

## Structure

- `site/`: published as is. `generator.html` holds the scanner snippet and the ZIP templates, `app.js` renders and sends the form.
- `tests/`: `*.test.mjs` run offline, `live.mjs` uses a real Google Form.
- `.github/workflows/`: `test`, `secret-scan`, `live` (daily), `deploy` (push to `main` that changes `site/**`).

## Commands

- `npm ci && npm test`
- `npm run test:live` (each run adds one answer to the test form)

## Rules

- Publish `site/` without a build step. The generator loads JSZip 3.10.1 from jsDelivr to create ZIP files and loads the local ALTCHA widget only on `forms.techskills.academy`. Playwright is the only development dependency.
- Anything that talks to our own services runs only on `forms.techskills.academy` (`emailGate` in `generator.html`), so that other copies work without us.
- `app.js` must send what Google's own page sends; `tests/submit.test.mjs` compares the two.
- The generated `index.html` lives in `generator.html`, and `README.md` shows a hand-written copy: change both together.
- Every GitHub action is pinned to a commit SHA with the version in a comment.
