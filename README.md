# Google Forms Frontend

[![Tests](https://github.com/jurczykpawel/google-forms-frontend/actions/workflows/test.yml/badge.svg)](https://github.com/jurczykpawel/google-forms-frontend/actions/workflows/test.yml)
[![Live test](https://github.com/jurczykpawel/google-forms-frontend/actions/workflows/live.yml/badge.svg)](https://github.com/jurczykpawel/google-forms-frontend/actions/workflows/live.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Your own page on top of a Google Form. You keep collecting answers in Google Forms, but visitors see a clean, responsive page that you host and style. Plain HTML, CSS and JavaScript: no backend and no build step.

Try it: **[forms.techskills.academy](https://forms.techskills.academy)**. The interface is in Polish.

![Home page](docs/screenshots/home.png)

## Quick start

1. Open the [generator](https://forms.techskills.academy/generator.html), paste the address of your form and click **Analizuj**.
2. Copy the scanner code. Open your form, press F12, paste the code into the console and press Enter.
3. Paste the copied configuration back into the generator and click **Załaduj konfigurację**.
4. Download the ZIP (on forms.techskills.academy it asks for your e-mail first) and upload its files to any static host.
5. Send one trial answer and check that it shows up in Google Forms.

![Generator with a scanned form](docs/screenshots/generator.png)

The result, on a desktop (1440 px) and on a phone (390 px):

<img src="docs/screenshots/form-1440.png" alt="Generated form on a desktop" width="68%"> <img src="docs/screenshots/form-390.png" alt="Generated form on a phone" width="25%">

## By hand

Put [`app.js`](site/app.js), [`styles.css`](site/styles.css) and [`config.js`](site/config.js) from `site/` next to this `index.html`:

```html
<!DOCTYPE html>
<html lang="pl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Formularz</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <div class="form-wrapper">
            <div class="form-header">
                <h1 id="formTitle"></h1>
                <p id="formDescription"></p>
            </div>
            <form id="customForm" class="custom-form">
                <div id="formFields"></div>
                <button type="submit" class="submit-btn" id="submitBtn">
                    <span class="btn-text">Wyślij</span>
                    <span class="btn-loader"></span>
                </button>
            </form>
            <div id="successMessage" class="success-message"><h2></h2><p></p></div>
            <div id="errorMessage" class="error-message"><h2></h2><p></p></div>
        </div>
    </div>
    <script src="config.js"></script>
    <script src="app.js"></script>
</body>
</html>
```

Then edit `config.js`:

- `googleFormUrl`: your form's address with `/formResponse` in place of `/viewform`.
- `fields`: one entry per question. To find the `entry.…` names, use **Get pre-filled link** in the Google Forms menu, fill in every question and read the names from the link.
- `sections`: for a form with more than one section, set the number of sections. Without it Google drops the answers from section 2 onwards.

## Question types

| Google Forms question | `type` in `config.js` |
|---|---|
| Short answer | `text` (`email` when the question validates an e-mail address) |
| Paragraph | `textarea` |
| Multiple choice | `radio` |
| Checkboxes | `checkbox` |
| Dropdown | `select` |
| Linear scale | `linear-scale` |
| Date (with year, without time) | `date` |
| Time of day | `time` |

A hand-written configuration can also use `tel`.

## Limitations

- **The page cannot see whether Google accepted an answer.** The browser hides Google's reply, so the thank-you message appears even when Google refused the answer. Always send a trial answer after publishing.
- All sections are shown at once. "Go to section based on answer" branching has not been tested.
- The "Other" option, grids, file uploads and star ratings are left out. The scanner lists what it skipped.
- The form must be open to people who are not signed in.
- The generator's interface is in Polish.

## Colors

Change the variables at the top of `styles.css`: `--primary-color` and `--primary-hover`. The page background is the `background` gradient of `body`.

## Daily live test

Google can change how its forms are built at any time. Once a day [`live.yml`](.github/workflows/live.yml) walks the whole path against a real Google Form: it runs the scanner, builds the page, fills it in, sends it and reads Google's reply. After two failed attempts it opens an issue labelled `live-test`, assigned to the repository owner. The next successful run closes it.

To run it yourself (each run adds one answer to the test form):

```bash
npm ci
npx playwright install chromium
npm run test:live
```

## Host your own copy

Upload the `site/` folder to the root of a domain on any static host. To try it locally:

```bash
python3 -m http.server 8000 --directory site
```

The e-mail step and the captcha work only on `forms.techskills.academy`. Your copy offers the download right away and sends nothing to our mailing server.

## Development

`npm ci && npm test` runs the tests without network access. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Third-party components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
