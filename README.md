# This repo holds my own web site

My site shows my code work and my CV.
[`kuhy.duckdns.org`](https://kuhy.duckdns.org/) serves it.

The site keeps a small, clean look, and it fits each screen size.
Its build needs no keys.
The site pulls the list of my code work live from the `GitHub REST API`.
Each page load asks `GitHub` just once, since it caps guests at 60 calls an hour.
That answer names one language for each repo, so `src/data/repo-languages.json` holds the rest.
Run `pnpm sync:languages` to renew that file.
It draws the CV from `src/data/cv.json`.
`public/cv.pdf` holds that same CV as a `PDF`.
The browser works out how long I held each job.
Each blog post keeps its text on disk in `markdown`.
The build turns each post into a fixed `HTML` page.
So each post has its own name and its own link card.

## These tools build the site

- `Astro 7` builds a fixed site, with no `UI` frame.
- `TypeScript` (`strict`) checks the types in the code.
- `<script>` files in `src/lib/` hold the live parts.
- A `content collection` plus `remark-gfm` read the posts.
- `lowlight` marks up the code blocks.
- `@kuhyx/web-ui` gives the site `tokens.css`.
- `ESLint 10` checks the code with a `flat config`.
- That check runs `typescript-eslint` `strict` and `stylistic` (`type-aware`).
- It runs `eslint-plugin-astro` too.
- `astro check` checks the `.astro` files.
- `Vitest` runs the tests (`jsdom`, `Astro Container API`).
- The tests must reach 100% coverage on `src/**/*.ts`.
- `pnpm` sets up the code from the web.

## These lines run the main jobs

```bash
pnpm install
pnpm dev        # this command starts a local `dev` server
pnpm lint       # this command runs the steps `blog lint`, `astro sync`, `tsc --noEmit`, `eslint src`, and `astro check`
pnpm test       # this command runs the tests with `vitest run`
pnpm coverage   # this command runs `vitest run --coverage`, and each bar sits at `100%`
pnpm build      # this command runs `blog lint`, `astro check`, and `astro build`, and writes `dist/`
```

`pnpm preview` serves `dist/`.
But just the `Caddy` config treats a lost path the right way.
It sends back `404.html` with a real 404 code.

## Each page fits in one answer

A server that meets a new browser sends about 14 KB, and then it must wait.
So each page of this site is one file below 14,000 bytes, packed with `Brotli`.
The file holds its own styles, scripts, and logo.

- `scripts/one-response.ts` runs at the end of `astro build`.
- It puts the scripts in the page, and it writes a `.br` and a `.gz` file next to each text file.
- It prints the size of each page, and the build fails when a page is too big.
- A long blog post only gets a warning, so it still goes out.
- The hidden game menu and the Christmas show stay in their own files, and the browser gets them only when they start.

## The site dresses up for Christmas

From December 24 to January 6, the site puts on a small show.
The browser checks the date on the Polish clock, so I never switch it on by hand.

- Light snow falls and piles up on the cards, and the cursor brushes it off.
- The logo wears a red hat.
- The page grows dark at dusk, and a star comes out at sunset in Warsaw.
- A click on the star opens a tree that holds each of my repos.
- Just after midnight on Christmas Eve, the animals walk by and talk for an hour.
- The hidden game menu turns red and green.
- The 404 page lays a table with one free plate.

The snowflake at the bottom left turns it all off at once.
The browser keeps that choice, and one more click brings the show back.
Add `?christmas=2026-12-24T16:00` to a link, and the page shows that hour on any day.

## You write a post like this

Each post gets one folder in `src/content/blog/`.
**The folder name sets the slug.**
So the site serves `src/content/blog/why-i-built-todo/` at `/blog/why-i-built-todo`.

```
src/content/blog/why-i-built-todo/
  DOCS-index.md     <- the post
  screenshot.png    <- an image that the post links as ./screenshot.png
```

The post needs the `DOCS-` start on its name.
`scripts/check_md_naming.sh` checks the names of `.md` files.
The `md-naming` `CI` job checks them too, and it scans the whole tree.
Both checks pass the base names `README`, `CLAUDE*`, `DOCS*`, and `TODO*`, and no more.
That gate keeps one mark for `TODO` files, the mark that drops a task.
A post must not hold that mark.
This page does not quote the mark, since the quote would fail the check.

`src/lib/post-schema.ts` sets strict rules for the front block.
A strange key or a bad key fails the build.
The build then names the file.

```yaml
---
title: Why I built todo
date: 2026-08-29        # the post sets its date in this one place, in the form `YYYY-MM-DD`
summary: One line, used on the index and in link previews.
tags: [flutter, sync]   # you may skip this key
cover: ./cover.png      # you may skip this key; it takes `PNG` or `JPG`, since `scrapers` skip `SVG`
draft: false            # you may skip this key; true hides the post from each page
---
```

The build finds each image.
So each image gets a `URL` with a hash of its data.
A wrong path **fails `pnpm test`**, so the site never ships a 404.
The build never folds an image from `src/content/blog/` into the page as a `data URI`.
The `cover:` needs a real `URL` that a bot can load, for `og:image`.
So the build keeps each such image in its own file.

## You can write a post in the browser

`src/admin/` holds a small server.
That server edits the same folders that you would edit by hand.
It writes `DOCS-index.md` and drops each new file next to it.
Then it runs the build, and the change goes live.
It runs in its own process, and the site does not run it.
The site stays a fixed `dist/`, and no server stands in front of it.

```bash
pnpm build:admin                                    # this command builds the server and the editor page
node dist-admin/admin.js session-secret             # this command prints a `32-byte` key in `hex`
printf 'your password' | node dist-admin/admin.js hash-password

PW_ADMIN_SESSION_SECRET=... PW_ADMIN_PASSWORD_HASH=... pnpm admin
```

`build:admin` makes two things in `dist-admin/`.
`admin.js` holds the server.
`client/` holds the editor page.
The server serves the page and its code on its own.
So you must build both before it shows you a thing.

Then you can load `/admin`.
These keys set up the server:

- `PW_ADMIN_PASSWORD_HASH` has no default value.
  - You must set it.
  - It holds a `scrypt` hash, and it never holds the password.
- `PW_ADMIN_SESSION_SECRET` has no default value.
  - You must set it.
  - It needs a length of at least 32 `chars`, and it signs the session cookie.
- `PW_ADMIN_HOST` has the default value `127.0.0.1`.
  - I chose that value, the `loopback`, with care.
- `PW_ADMIN_PORT` has the default value `4321`.
- `PW_ADMIN_ROOT` has the default value `process.cwd()`.
  - It names the root of the repo.
  - The build takes that folder as its work folder too.

**You must reach it through `localhost`, and never through a plain `http` `LAN` link.**
The session cookie has the `Secure` flag.
Let's say that a browser loads the editor page from `http://192.168.x.x`.
It takes the sign in, and then it drops the cookie with no word.
So each request after that gets a 401.
Each browser lifts that rule for `localhost`.
So the live server ties its port to the `loopback`.
You reach it through an `SSH tunnel`:

```bash
ssh -N -L 4321:127.0.0.1:4321 <server>   # then you load `http://localhost:4321/admin`
```

I gave it no `Caddy` route, and I made that choice with care.
The site is public, but the web can't reach its editor at all.

The server keeps these rules.
A test checks each rule, so no rule hangs on a good wish.

- The server turns down a save when the post names a lost image.
  - So the disk must hold each image that the post names.
  - That check reads the main text and `cover:`.
  - The server runs the check **before** it writes a file.
  - `posts.test.ts` runs the same check on the posts in the repo.
  - So the editor can't make a post that the repo would turn down.
- `guards.ts` lists the slugs and image file names that it lets in.
  - So it never needs to block `..` and `/` one by one.
- The server runs one build at a time.
  - Two saves in a row wait in line, so they don't share `dist/`.
- The server caps the sign in tries of all users as one pool.
  - Five fails lock it for 15 minutes.
- A save runs the full `pnpm build`.
  - That build runs the steps `blog lint`, `astro check`, and `astro build`.

The editor writes plain files.
You commit those files like each other change.

## The code has this shape

- `src/lib/` holds the shared code.
  - `github.ts` and `projects.ts` build the feed of my code work.
  - The browser draws that feed.
  - `duration.ts` and `cv-durations.ts` count the live job times.
  - `markup.ts` draws the `**bold**` runs.
  - The files `frontmatter.ts`, `post-schema.ts`, `posts.ts`, and `markdown-images.ts` load the posts.
  - `head.ts` writes the `meta` tags for each page.
  - `nav.ts` holds the `nav` code.
  - `christmas/` holds the Christmas show, and `season.ts` in there sets its dates.
  - `site.ts` holds the public root `URL`.
  - `rehype-highlight-lite.ts` and `rehype-external-links.ts` shape the `markdown`.
  - A few files write the text for bots (`AgentReady`).
  - `agent-head.ts` writes the links to the `catalog`, `llms`, and `mirror` files.
  - It writes the `JSON-LD` and the `404` head too.
  - `discovery.ts` writes the files `robots.txt`, `sitemap.xml`, `llms.txt`, and `ai-catalog.json`.
  - `mirror.ts` and `cv-markdown.ts` write `/index.md`, `/blog.md`, and `/blog/<slug>.md`.
  - `jsonld.ts` holds the last of that code.
- `src/pages/` holds the routes and the end points.
  - The routes have the names `index`, `blog/index`, `blog/[slug]`, and `404`.
  - The end points have the names `robots.txt`, `sitemap.xml`, and `llms.txt`.
  - Two more end points have the names `.well-known/ai-catalog.json` and `[...path].md`.
  - `src/layouts/base.astro` holds the base page.
- `src/content.config.ts` sets up the `blog` set of posts.
- `src/components/` holds the `.astro` parts.
  - It holds `hero`, `projects`, `markup`, `cv-section`, `experience-item`, and `site-nav`.
  - It holds `home`, `blog-index`, `post-page`, `post-body`, `post-meta`, and `not-found`.
  - `christmas.astro` holds the snowflake switch.
- `src/content/blog/` holds the posts.
- `src/admin/server/` holds the code of the editor's server.
  - `handler.ts` holds each route in one pure `function`.
  - `shell-routes.ts` serves the page, its files, and the `service worker`.
  - `validate.ts`, `deps.ts`, and `responses.ts` help `handler.ts`.
  - It also holds the files `store.ts`, `guards.ts`, `auth.ts`, `rate-limit.ts`, and `builder.ts`.
  - `index.ts`, `node-fs.ts`, `process.ts`, and `config.ts` touch the real world.
- `src/admin/client/` holds the editor page: `index.html`, `editor.css`, and `editor*.ts`.
  - The page puts the user's work on the device first, and it works offline.
  - It keeps each save, each drop, and each picked image on the device.
  - `offline-store.ts` and `files.ts` do that job.
  - They sync the work once the server comes back up.
  - `sw.ts` and `sw-shell.ts` keep a copy of the page.
  - So the browser still shows `/admin` when the server is down.
- `src/data/` holds `cv.json` (the text) and `cv.ts` (the view with types).
  - `repo-languages.json` holds the languages of each repo.
- `public/cv.pdf` holds the built CV, and the site lets you save it.

## My home server runs the site

A shared `Caddy` edge on my home server serves the fixed `dist/`.
`setup_personal_website.sh` sets up the site.
My [`testsAndMisc`](https://github.com/kuhyx/testsAndMisc) repo holds that script.
That repo holds it since the script moves `Gitea` as well.
The script runs the `reverse-proxy` edge too.
It builds this repo and serves `dist/` from a `container` on the `loopback`.
`Caddy` serves that `container` on `kuhy.duckdns.org`.
