# Bolen Bookkeeping website

Static Astro site for https://bolenbookkeeping.com, hosted on Netlify.

    npm install
    npm run dev       # local preview at http://localhost:4321
    npm run build     # writes dist/
    npm run check     # launch checks on dist/ (Netlify runs this too, and a failure stops the deploy)
    npm run images    # remakes photo crops and icons after a new logo or headshot

## Where things live

| To change | Edit |
|---|---|
| Phone, hours, price, service area, Google profile | `src/data/business.json` |
| Reviews | `src/data/reviews.json` (word for word from Google, with permission) |
| Page text, titles, descriptions | `src/pages/` |
| Colors, type, spacing | Top of `src/styles/global.css` |
| Hero landscape | `src/components/Scene.astro` and `src/lib/ridges.ts` |
| Old-URL redirects | `public/_redirects` |
| Share image | `public/images/og-default.jpg` (1200x630, replace by hand) |

The price, hours and answers also appear in sentences on some pages, so search `src/pages/` after changing a fact.

## Live Google reviews

Off until a key exists. Without one, the three written reviews show and nothing loads from Google.

1. In Google Cloud, enable Maps JavaScript API and Places UI Kit API.
2. Create a key limited to `https://bolenbookkeeping.com/*` and to those two APIs. Set a low daily quota and a budget alert.
3. In Netlify, add it as `PUBLIC_GOOGLE_MAPS_API_KEY` and redeploy.
4. Check that Teresa's listing shows. It has no public address, so it may not. If it doesn't, remove the key.

## Netlify

- Turn on Forms > Enable form detection, then redeploy. Send notifications to teresa@bolenbookkeeping.com and submit a real test.
- After the custom domain is live, add to `public/_redirects`, with the real site name:
  `https://SITE-NAME.netlify.app/* https://bolenbookkeeping.com/:splat 301!`
