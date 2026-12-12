# Hoodlum Asylum

This GitHub Pages site is a redirect.

The live site is **https://hoodlumasylum.com/**.

`www.hoodlumasylum.com` is kept on GitHub Pages so the existing Wix DNS CNAME keeps working. Previous site versions remain in git history.

## Maat community preview

The Egyptian Maat community preview lives at [`/maat/`](maat/index.html). The site root stays a redirect, so the www domain still opens the live site.

The preview includes **AI Theme & Banner Studio** on your profile: a text prompt (and an optional picture) paints a header banner and a matching theme in the browser. Nothing is uploaded and no API key is required. Apply saves the theme in `localStorage`.

Open it locally:

```bash
python3 -m http.server 8080
```

Then visit `http://127.0.0.1:8080/maat/#/profile`.
