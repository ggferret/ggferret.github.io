# Nathan Ferrel — Writings

My writing site. Each writing is a plain text file in `writings/`. When a change lands on `main`, GitHub builds the site and puts it online by itself.

## Add a new writing

1. Make a new file in `writings/`, named like `2026-12-21-my-title.md`. The part after the date becomes the page's address.
2. Start it with this header, then write underneath:

```
---
title: My Title
date: 2026-12-21
category: Faith
blurb: One sentence that shows up in the list.
image: my-photo.jpg
preview: my-preview.png
---

First paragraph.

Second paragraph. Leave a blank line between paragraphs.

> A paragraph that starts with > shows up as a quote.
```

- **category** picks the tab the writing goes under. A new category gets its own tab automatically.
- **preview** is optional. It's the big picture that shows when you post the link on X, iMessage and other apps. Make it 1200 × 630 pixels, put it in `images/`, and write its file name here. With no preview, the writing's **image** is used, and if there's no image either, the site's preview from `site.json` is used.
- **image** is optional. Put the picture in the `images/` folder and write its file name here. With no image, the writing gets a colored tile with its category on it.
- - Inside a paragraph you can use `*italic*`, `**bold**` and `!!red text!!`.
- To put a picture inside a writing, upload it to `images/`, then write `![A short caption](the-file-name.jpg)` on its own line. Leave out the caption with `![](the-file-name.jpg)`.

3. Save it (on GitHub: **Commit changes**). The site updates in about a minute.

You can do all of this on github.com, even from your phone: open the `writings` folder, tap **Add file → Create new file**, and paste in the header and your writing. To add a picture, open `images` and use **Add file → Upload files**.

## Change your info

Everything about you is in `site.json`:

- **bio**: the line under your name
- **photo**: put a picture of yourself in `images/` and write its file name here, like `"photo": "me.jpg"`. With no photo, your initials show.
- **preview**: the big picture that shows when you post a link to the home page or a tab (1200 × 630 pixels, in `images/`)
- **url**: the site's address, used for the link previews
- **tabs**: the tabs in the top bar, in order
- **socials**: your username for each one, like `"instagram": "nathanferrel"`. Empty ones are hidden.

## Imposter game

The party game lives in `src/imposter/` and goes online at `/imposter/`. To add or change words, edit `src/imposter/words.js`. Each one is written `Secret Word:hint`, with a comma and a space between them.

## Colors

The colors are at the top of `src/style.css`.

## Try it on a computer

With Node installed, run `node build.js`, then open `dist/index.html` in a browser.

## Putting it online

The site is at https://nathanferrel.com. GitHub builds and publishes it by itself whenever a change lands on `main`. This works because **Settings → Pages → Source** is set to **GitHub Actions**.

## The nathanferrel.com domain

The `CNAME` file holds the domain. To change the domain, edit that file and the **Custom domain** box in **Settings → Pages**.

Setting it up the first time:

1. In the repo, go to **Settings → Pages → Custom domain**, type `nathanferrel.com`, and save.
2. Where you bought the domain, add these DNS records:
   - Four `A` records for `@`, pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
   - One `CNAME` record for `www`, pointing to `ggferret.github.io`
3. DNS can take up to a day to update. Once GitHub's check passes, turn on **Enforce HTTPS** in **Settings → Pages**.
