# Learn AVA

A short practice game for learning [AVA](https://www.ava-fit.com). Choose what you do, run a practice event or a practice venue, and see what your choices change.

**Play:** https://ava-athletes-venues-adventures.github.io/doors-open/

Nothing in the game touches a real AVA account. It has no sign-in, and the game's code collects and stores nothing.

## Levels

| I run events | I run a venue |
| --- | --- |
| 1. Open your business | 1. Open your venue |
| 2. Get ready to be paid | 2. Answer the requests |
| 3. Publish your event | 3. Plan the floor (an idea, not in AVA yet) |
| 4. Share the work | |
| 5. Check in your guests | |

Every level is open from the start and takes a minute or two. A link can open one level in one language, for example `?lang=th#publish`.

## Languages

English is complete. Thai, Chinese, Japanese, Korean, Indonesian, Malay, Filipino, Vietnamese, Burmese, Khmer, Hindi, German and Arabic are complete drafts written by AI. No native speaker has checked them yet, so the game shows "Draft translation" in those languages.

To improve a translation, edit its file in `i18n/`. Keep words in `[square brackets]` and `{curly brackets}` unchanged: the game replaces them with AVA's own labels and with numbers. The word between `*stars*` is shown in colour. When a native speaker has approved a file, change its `status` from `draft` to `reviewed`.

## Run it

Open `index.html` in a browser. There is nothing to install.

To pack the game into one file, `dist/learn-ava.html`:

```bash
node tools/build.mjs
```

To test the rules and the translations (needs Node.js 18 or newer):

```bash
node --test tests/game.test.js
```

## Where things are

- `js/game.js`: the rules and levels, with no page code
- `js/app.js`: the page
- `js/city.js` and `js/room.js`: the drawn city and the floor plan
- `i18n/`: the words, one file per language
- `data/labels.js`: AVA's own button labels, so the practice matches the app (copied on 16 December 2026)

## Rights

© AVA. All rights reserved. The code is public so that people can play and read it; no open-source licence has been given. The Manrope font in `fonts/` has its own licence, the SIL Open Font License.
