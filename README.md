# Learn AVA

A short practice game for learning [AVA](https://www.ava-fit.com). Choose what you do, make a few decisions, and see what they change. There are 21 short levels for organisers, venues, communities, service providers, brands and guests.

**Play:** https://ava-athletes-venues-adventures.github.io/doors-open/

Nothing in the game touches a real AVA account. It has no sign-in, and the game's code collects and stores nothing.

## Levels

| Path | Levels |
| --- | --- |
| I run events (`#for-event`) | Open your business, Get ready to be paid, Let AVA AI write the draft, Publish your event, Share the work, Sell more tickets, Win a sponsor, When a guest cancels, Check in your guests, Run the evening |
| I run a venue (`#for-venue`) | Open your venue, Answer the requests, Plan the floor (an idea, not in AVA yet) |
| I lead a community (`#for-club`) | Open your community, Look after your members |
| I offer a service (`#for-service`) | Show what you offer, Say yes to a job |
| I run a brand (`#for-brand`) | Sponsor an event |
| I go to events (`#for-guest`) | Get your tickets, When plans change, Ask for a place |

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
- `js/more.js`: more levels, and the six paths on the first page
- `js/app.js`: the page
- `js/city.js` and `js/room.js`: the drawn city and the floor plan
- `i18n/`: the words, one file per language
- `data/labels.js`: AVA's own button labels, so the practice matches the app (copied on 16 December 2026)

## Rights

© AVA. All rights reserved. The code is public so that people can play and read it; no open-source licence has been given. The Manrope font in `fonts/` has its own licence, the SIL Open Font License.
