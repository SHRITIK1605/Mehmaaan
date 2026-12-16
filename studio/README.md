# Mehmaaan Studio (Upsell prototype)

No-code guest portal builder behind the dashboard's **Upsell** module. Hosts pick hospitality components (three layouts each), set up buffet and food ordering independently, theme the portal and publish it. Guests open the portal on the same link as web check-in and book extras; those requests show up under Requests.

Frontend only: React 19, TypeScript, Tailwind 4, Lucide, dnd-kit. State lives in localStorage (`mehmaaan-studio-v1`).

```
npm ci
npm run dev     # http://localhost:5173
npm run build   # dist/index.html, a single self-contained file
```

The build is copied to `dashboard/studio.html`. The dashboard's Upsell page embeds `studio.html#home`; a guest's `#stay-<code>` route embeds `studio.html#guest` and hands over the guest's name and dates through localStorage (`mehmaaan-studio-guest`).

Photos are Unsplash URLs with an illustrated fallback when a photo can't load. Hosts can upload their own images (scaled down in the browser).
