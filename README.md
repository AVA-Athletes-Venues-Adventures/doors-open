# Doors Open

A short practice game for learning [AVA](https://www.ava-fit.com). You run a small rooftop event: set it up in a practice copy of AVA, publish it, send the link to your neighbours and handle a late change.

**Play:** https://ava-athletes-venues-adventures.github.io/doors-open/

Nothing in the game touches a real AVA account. It has no sign-in, and the game's code collects and stores nothing.

## Status

This is an early preview of one level, "Publish your event".

| Language | State |
| --- | --- |
| English | Complete |
| Thai | Complete draft, written by AI, not yet checked by a native speaker |
| Arabic, Burmese | Partly translated, only to test the layout. Open with `?lang=ar` or `?lang=my` |

## Run it

Open `index.html` in a browser. There is nothing to install.

To pack the game into one file, `dist/doors-open.html`:

```bash
node tools/build.mjs
```

To test the rules (needs Node.js 18 or newer):

```bash
node --test tests/game.test.js
```

## Where things are

- `js/game.js`: the rules, with no page code
- `js/app.js`: the screens and buttons
- `js/scene.js`: the drawings
- `i18n/strings.js`: the story text, by language
- `data/labels.js`: AVA's own button labels, so the practice screens match the app

To improve a translation, edit that language in `i18n/strings.js`. Keep words in `[square brackets]` and `{curly brackets}` unchanged: the game replaces them with AVA labels and numbers.

## Rights

© AVA. All rights reserved. The code is public so that people can play and read it; no open-source licence has been given.
