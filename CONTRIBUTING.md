# Contributing

## Setup

Node.js 24. There is no build step: the files in `site/` are what gets published.

```bash
npm ci
npm test
python3 -m http.server 8000 --directory site
```

## Tests

- `npm test` runs offline against recorded Google Forms data (`tests/*.json`, `tests/*.txt`).
- `npm run test:live` talks to a real test form and adds one answer to it. It needs `npx playwright install chromium`. Run it when you change the scanner or the way answers are sent.

## Pull requests

1. Add a failing test for the change, then make it pass.
2. Keep the pages free of build steps and avoid adding dependencies beyond the generator’s existing JSZip and ALTCHA libraries.
3. Describe what the user will notice and add a line to `CHANGELOG.md`.
