# Embudu Village: concept website

A concept website for Embudu Village, a barefoot island resort in South Malé Atoll, Maldives (open since 1979), built in the resort's own brand.

**Concept by Dheemi Studio. Not the official website of Embudu Village. Photos: Embudu Village.**

Live preview: https://muaaadh.github.io/embudu-village-concept/ (not indexed: `robots.txt` disallows everything and every page carries `noindex, nofollow`).

## What it is

A pitch mockup. It keeps every feature of the current site (https://www.embuduvillage.com/), adds a demo booking flow, and presents it all the way a resort website should look: full-bleed photography, large light headlines, quiet hairline details and slow motion. Four pages:

| Page | What is on it |
| --- | --- |
| `index.html` | Aerial slideshow with the resort's tagline "Your timeless island escape", welcome, the two room types, the house reef, dining hours, experiences slider, celebrations, guest reviews, award badges, getting here (route map and transfer fares), closing call to book, Instagram |
| `stay.html` | Superior Beach Bungalow and Water Villa in depth (photos, facts, amenities, guest quotes, the window in the floor), then a side-by-side comparison |
| `island.html` | Experiences and Serena Spa, the four dining venues with hours and menus, facilities and HIRI Boutique, celebrations, all ten award badges, a 15-photo gallery with lightbox |
| `plan.html` | Location (route map, interactive map on request, resort map), travel guide (FAQ), special offers, contact form, media downloads, blog links, sitemap |

The booking panel ("Book now" in the header, "Book your stay" on phones, and the room buttons) opens from every page and walks through seven steps. **It is a demo:** it stores nothing and sends nothing. In production it would connect to whichever booking engine Embudu chooses. The contact form and newsletter sign-up are demos too. Links such as `plan.html?subject=Milestones%20in%20Paradise#contact` fill in the contact form's subject.

## Brand

- **Logo:** the resort's own vector logo, taken from its website: full colour (`assets/logo/embudu-logo.svg`, teal lettering and the gold sea urchin) on light backgrounds, white (`embudu-logo-white.svg`) over photos and deep teal. `embudu-emblem.svg` is the same file cropped to the urchin, used as a small ornament. The favicon uses the same urchin path. Nothing is redrawn.
- **Colours:** logo teal `#00AFC4` and logo gold `#F6C159`, the live site's button teal and sage, white and a pale aqua for most of the page, and a deep teal `#0A4C53` for the menu, footer and a few contrast moments. Small teal text and buttons use a darker teal (`#0D7A84`) so they pass WCAG AA.
- **Type:** the live site's own fonts. Poppins for everything (light 200 for headlines), and Playfair Display italic for one accent word per headline and for quotes. Both are self-hosted woff2 files in `fonts/`, under the SIL Open Font License 1.1.

## Run it locally

It is a plain static site: no build step, no dependencies to install.

```sh
git clone https://github.com/muaaadh/embudu-village-concept.git
cd embudu-village-concept
python3 -m http.server 8000
# open http://localhost:8000/
```

All paths are relative, so it works both at the root and under the `/embudu-village-concept/` sub-path GitHub Pages uses.

## Structure

```
index.html stay.html island.html plan.html
css/    base.css (design tokens, header, menu, footer, shared components), booking.css, home.css, stay.css, island.css, plan.css
js/     main.js (smooth scroll, header, menu, sliders, lightbox, dialogs, reveals), booking.js, home.js, stay.js, island.js, plan.js
vendor/ GSAP 3 + ScrollTrigger (GSAP standard no-charge licence), Lenis (MIT)
fonts/  Poppins 200/300/400/500/600 and Playfair Display italic (variable), SIL OFL 1.1, self-hosted woff2
assets/ the resort's logo (SVG), favicon, ocean sound loop
```

The header, menu, footer and mobile booking bar are repeated in each page between `<!-- @chrome:… -->` comments; keep the four copies identical when editing them.

## Photos and sources

- **Photos:** every photo is the resort's own, hotlinked from its image host `https://embuduvillage.eme-devops.com/`. No stock photos, no other resorts' photos, no AI images. If a photo fails to load, a placeholder shows its alt text. **A live build must move the images to the resort's own production domain** and serve properly sized versions (`srcset`, AVIF/WebP). A few source photos are only 800px wide and look soft on very large screens.
- **Facts:** all facts, blog titles, download names and guest reviews come from the live site (crawled 11 Dec 2026) and the client brief.
- **Award badges:** the real badge images from the resort's site. The live site's captions do not match its own badges (for example, the image filed under "HolidayCheck Gold Award 2020" is an Agoda 2021 badge), so each badge here is captioned with what the badge itself shows. The home page shows nine of them and leaves out the COVID-era Hotel Resilient badge; the island page shows all ten.
- **Corrections:** check-in is 14:00, as in the live FAQ (the live accommodation page says 13:00).
- **Ocean sound** ("Hear the reef" in the menu, off by default): "Beach sounds South Carolina" by Anthropic42, public domain, via Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Beach_sounds_South_Carolina.ogg). It is trimmed, filtered and looped. For production, replace it with a recording made on Embudu's own house reef.

## To check with the resort

- The Water Villa guest quote is credited "Amman, Qatar" in the room copy, while the live reviews list an "Ammar" from Qatar. Worth confirming the spelling.
- The resort map on the plan page is the resort's own emergency map (it includes staff areas and the "Restaurent" typo). A map drawn for guests would be better.
- The live offers page lists no individual offers, so none are invented here; the offers section points to reservations.

### Photos to shoot for the real build

- The view down through the Water Villa floor window at midday.
- A guest's feet stepping from sand into the shallows on the house reef (no face).
- The sand floor of the bar at golden hour.
- A top-down drone shot of the island with the reef edge at low tide.
- The main restaurant laid for breakfast at 07:00.
- A snorkel mask resting on the beach with the reef behind.

## Accessibility and motion

- **Structure:** semantic landmarks, one `h1` per page, a skip link and visible focus states on every control.
- **Contrast:** text meets WCAG AA, including text over photos, which always sits on a scrim.
- **Dialogs:** the menu, booking panel, resort map and lightbox all trap focus, close with Esc and return focus to the control that opened them.
- **Reduced motion:** with `prefers-reduced-motion`, smooth scrolling, the slideshow and every scroll animation are off, and all content is visible from the start.
- **No JavaScript:** all content stays readable; the menu still opens and the booking buttons fall back to the contact form.
