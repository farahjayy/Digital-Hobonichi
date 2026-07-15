# Hobonichi 🌙

A private, one-page-per-day journaling app inspired by the Hobonichi Techo
paper planner. You write once — your words automatically become a journal, a
gratitude log, a mood graph, and a habit tracker.

- **One page per day.** Fill it in through the day, finish it at night.
- **The nightly ritual.** Tap the 🌙 button before bed to write tomorrow's
  to-do list, sketch tomorrow's schedule, and plan meals. Tomorrow morning,
  it's all waiting on tomorrow's page.
- **Completely private.** No accounts, no servers. Everything lives on your
  device, and (optionally) in a hidden app folder of your own Google Drive
  that only this app can see.
- **Works offline, always.** It's an installable app (PWA) — add it to your
  home screen and it works with no internet at all.

---

## Running it on your computer

You need [Node.js](https://nodejs.org) (version 20 or newer) installed. Then:

```bash
npm install       # once, to download dependencies
npm run dev       # start the app at http://localhost:5173
```

Other useful commands:

```bash
npm run build     # create the production build in dist/
npm run preview   # try the production build locally
npm test          # run the unit tests
npm run e2e       # run the end-to-end tests (Playwright)
```

## Putting it online

The app is a static site — the `dist/` folder is the whole thing. Host it
anywhere that serves files over HTTPS: Netlify, Vercel, Cloudflare Pages,
GitHub Pages, etc.

1. Run `npm run build`.
2. Upload/deploy the `dist/` folder to your host of choice.
3. Visit the site on your phone and use "Add to Home Screen" — it installs
   like a real app and works offline from then on.

---

## One-time Google Drive setup (about 10 minutes)

Sync is optional — the app is fully usable without it. But if you'd like your
journal to follow you between phone and laptop, you connect it to **your own**
Google Drive. Because there's no company server, *you* create the (free)
Google "app registration" that lets the app talk to your Drive. You only do
this once.

> Nothing here costs money, and no one else can see your journal. The app
> only ever asks for permission to its own hidden app folder — it cannot see
> your real Drive files.

1. **Open the Google Cloud Console.** Go to
   [console.cloud.google.com](https://console.cloud.google.com) and sign in
   with your normal Gmail account.

2. **Create a project.** Click the project picker at the top → **New
   Project**. Name it anything (e.g. "Hobonichi") and click **Create**. Make
   sure it's selected afterwards.

3. **Enable the Drive API.** In the search bar at the top, type "Google Drive
   API", open it, and click **Enable**.

4. **Set up the consent screen.** Search for "OAuth consent screen" (it may
   be under "Google Auth Platform"). Choose:
   - **User type:** External → **Create**.
   - **App name:** Hobonichi. **User support email:** your own Gmail.
     **Developer contact:** your own Gmail again. Save through the steps —
     you can leave everything else empty.
   - Under **Audience** (or "Test users"), click **Add users** and add your
     own Gmail address. Because the app stays in "Testing" mode, only you
     can ever connect it. That's exactly what we want.

5. **Create the Client ID.** Search for "Credentials" → **Create
   Credentials** → **OAuth client ID**.
   - **Application type:** Web application.
   - **Name:** Hobonichi.
   - Under **Authorized JavaScript origins**, click **Add URI** and add both:
     - `http://localhost:5173` (for running it on your computer)
     - your deployed address, e.g. `https://your-site.netlify.app`
   - Click **Create**. Google shows you a **Client ID** — a long string
     ending in `.apps.googleusercontent.com`. Copy it.

6. **Paste it into the app.** Open Hobonichi → **Settings** → **Google Drive
   sync** → paste the Client ID → **Connect Google Drive**. A Google window
   pops up; pick your account and approve. Done — you never have to think
   about this again.

> **Heads-up:** Google may show an "unverified app" warning screen because
> this is your own personal registration, not a published product. Click
> "Continue" — you're only granting access to yourself.

## How sync behaves

- **Offline-first.** Every letter you type is saved to your device instantly.
  The network is never needed to write.
- **Background sync.** About 10 seconds after you stop writing (and whenever
  you leave the app), your journal is pushed to a single hidden file
  (`journal.json`) in your Drive's app folder. When you open the app or come
  back to it, it pulls the latest copy first.
- **Smart merging.** If you wrote on your phone this morning and your laptop
  this afternoon, the two copies are merged **day by day** — for each day
  (and for settings and your habit list), the most recently edited side wins.
  A whole file never steamrolls the other.
- **If sync fails** (no signal, token expired), nothing is interrupted — the
  app keeps working and retries quietly with the little status dot in
  Settings showing what's happening. Tap **Sync now** to retry immediately.
- **Backups.** Settings → **Download backup** saves a plain JSON file of
  everything. **Import backup** merges one back in (it never blindly
  overwrites newer entries). Drive also keeps its own automatic revisions of
  the sync file.

## Tech notes (for the curious)

React 18 + TypeScript + Vite, PWA via `vite-plugin-pwa`, state in Zustand,
storage in IndexedDB (`idb`), validation with `zod`, dates via `date-fns`,
hand-rolled SVG charts, plain CSS with design tokens. No backend; Google
Drive sync uses the `drive.appdata` scope only. Tests with Vitest and
Playwright.
