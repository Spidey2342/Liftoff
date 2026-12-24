# Liftoff

A goal tracker for entrepreneurs that feels like a game. Track money, goals, health and silly things with one tap, and watch your rocket climb.

This is the web frontend. It runs entirely on demo data, kept in your browser. There is no backend yet.

## Run it

You need Node.js 22 or newer.

```
npm install
npm run dev
```

Open the address it prints. On the sign-in page, **Use the demo account** gives you months of sample history.

`npm run build` makes the production version in `dist`.

## Connect a backend

[API.md](API.md) lists every request the app makes. Build those, then set `VITE_API_URL` in `.env.local` and the demo data switches off.

## Where things are

| Folder | What's in it |
|---|---|
| `src/pages` | The screens |
| `src/sections` | Landing page sections |
| `src/home`, `src/auth` | Pieces of the app and the account pages |
| `src/components` | Shared cards, grids and graphs |
| `src/api` | Requests and their types |
| `src/crew` | The crew’s shared rocket and its launch |
| `src/mocks` | The demo backend, to be replaced by the real one |

Built with React, TypeScript, Vite, Tailwind, Motion, three.js and MSW, which answers demo requests inside the page (no service worker).

## Older browsers

Supported from Chrome 88, Edge 88, Firefox 85 and Safari 14.1 (iOS 14.5), all from about early 2021. `vite.config.ts` rewrites the styling for them, `src/compat.ts` adds missing features, and the end of `src/index.css` holds the visual fallbacks. For colour mixing in components use `src/lib/color.ts` instead of CSS `color-mix()`.

The styling rewrite only runs in builds, so check older browsers with `npm run build` and `npx vite preview`.
