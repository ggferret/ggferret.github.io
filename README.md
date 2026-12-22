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
---

First paragraph.

Second paragraph. Leave a blank line between paragraphs.

> A paragraph that starts with > shows up as a quote.
```

- **category** picks the tab the writing goes under. A new category gets its own tab automatically.
- **image** is optional. Put the picture in the `images/` folder and write its file name here. With no image, the writing gets a colored tile with its category on it.
- You can use `*italic*` and `**bold**` inside a paragraph.

3. Save it (on GitHub: **Commit changes**). The site updates in about a minute.

You can do all of this on github.com, even from your phone: open the `writings` folder, tap **Add file → Create new file**, and paste in the header and your writing. To add a picture, open `images` and use **Add file → Upload files**.

## Change your info

Everything about you is in `site.json`:

- **bio**: the line under your name
- **photo**: put a picture of yourself in `images/` and write its file name here, like `"photo": "me.jpg"`. With no photo, your initials show.
- **tabs**: the tabs in the top bar, in order
- **socials**: your username for each one, like `"instagram": "nathanferrel"`. Empty ones are hidden.

## Colors

The colors are at the top of `src/style.css`.

## Try it on a computer

With Node installed, run `node build.js`, then open `dist/index.html` in a browser.

## Putting it online (one time)

In this repo on GitHub, go to **Settings → Pages**, and under **Source** choose **GitHub Actions**. The site is at https://ggferret.github.io/.

## Using nathanferrel.com

After you buy the domain:

1. In the repo, go to **Settings → Pages → Custom domain**, type `nathanferrel.com`, and save.
2. Where you bought the domain, add the DNS records GitHub shows you. These are four `A` records pointing to GitHub's addresses, plus a `CNAME` record for `www`.
3. Back in **Settings → Pages**, check **Enforce HTTPS** once it's available.
