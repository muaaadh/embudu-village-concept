# Embudu Village: concept website

A from-scratch concept website for Embudu Village, a barefoot island resort in South Malé Atoll, Maldives (open since 1979).

**Concept by Dheemi Studio. Not the official website of Embudu Village. Photos: Embudu Village.**

Live preview: https://muaaadh.github.io/embudu-village-concept/ (not indexed: `robots.txt` disallows everything and every page carries `noindex, nofollow`).

## What it is

A pitch mockup. It keeps every feature of the current site (https://www.embuduvillage.com/) and adds a demo booking flow. Four pages:

| Page | What is on it |
| --- | --- |
| `index.html` | The story: framed opening, the window in the floor (house reef), two ways to wake up (rooms), the sun's route (dining hours), five things to do, celebrations, since 1979 (awards and guest reviews), twenty minutes from Velana (transfers), closing |
| `stay.html` | Superior Beach Bungalow and Water Villa in depth |
| `island.html` | Experiences, Serena Spa, dining venues, facilities and HIRI Boutique, celebrations, awards, gallery with lightbox |
| `plan.html` | Location and resort map, travel guide (FAQ), special offers, contact form, media downloads, blog links, sitemap |

The booking panel ("Plan your stay") opens from every page. **It is a demo:** it stores nothing and sends nothing. In production it would connect to whichever booking engine Embudu chooses. The contact form and newsletter sign-up are demos too.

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
css/   base.css (design tokens and shared components), booking.css, home.css, stay.css, island.css, plan.css
js/    main.js (smooth scroll, header, menu, shared helpers), booking.js, home.js, stay.js, island.js, plan.js
vendor/ GSAP 3 + ScrollTrigger (GreenSock standard licence, free for commercial use), Lenis (MIT)
fonts/  Erode and General Sans from Fontshare (ITF Free Font License), self-hosted woff2
assets/ illustrated atoll map (SVG), procedural sand/light surfaces, ocean sound loop, favicon
```

## Photos and sources

- **Photos:** every photo is the resort's own, hotlinked from its image host `https://embuduvillage.eme-devops.com/`. No stock photos, no other resorts' photos, no AI images of the resort. If a photo fails to load, a rounded Sand placeholder shows its alt text. **A live build must move the images to the resort's own production domain** and serve properly sized versions (`srcset`/AVIF/WebP).
- **Facts:** all facts, award names, blog titles, download names and guest review headlines come from the live site (crawled 11 Dec 2026) and the client brief.
- **Corrections made:**
  - The duplicated "HolidayCheck Gold Award 2020" is listed once.
  - "Travller" is corrected to "Traveller".
  - Check-in is 14:00, as in the live FAQ. The live accommodation page says 13:00.
- **Award badges:** not used. On the live site the badge images do not match their award names; for example, the image filed under "HolidayCheck Gold Award 2020" is an Agoda 2021 badge.
- **Ocean sound** ("Hear the reef", off by default): "Beach sounds South Carolina" by Anthropic42, public domain, via Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Beach_sounds_South_Carolina.ogg). It is trimmed, filtered and looped. For production, replace it with a recording made on Embudu's own house reef.

## Surfaces to generate for production

The sand ripples, grain and light textures in `assets/surfaces/` are procedural stand-ins (SVG noise renders) for AI-generated abstract surfaces. These surfaces may show no buildings, rooms, food, people, boats or logos. Prompts for the real ones (Midjourney, Flux or Higgsfield; `--style raw --ar 16:9`; at least 2400px wide; exported as WebP under 250 KB):

1. **Wet sand ripples** (porthole background). Macro photograph looking straight down at wet white coral sand with soft ripple patterns left by a receding tide, early morning low sun from the left, gentle long shadows in each ripple, warm cream and pale beige tones, extremely fine grain detail, shallow depth of field at the edges, no shells, no footprints, no objects, no text, natural film photography, Kodak Portra 160 colour.
2. **Lagoon caustics.** Top-down photograph of sunlight caustic patterns dancing on a pale sandy seabed under one metre of clear turquoise lagoon water, soft rippling light network, calm water, Maldives colour palette of aqua and cream, no fish, no coral, no people, no text, high detail, natural light, calm and quiet mood.
3. **Palm shadow on lime wall.** Close photograph of the shadow of coconut palm fronds moving across a warm off-white lime-plastered wall, late afternoon tropical sun, soft edges on the shadow, subtle plaster texture, minimal composition with lots of empty space, no window, no door, no objects, no text, natural photography.
4. **Water surface from below.** Photograph from underwater looking up at the calm ocean surface, sunlight breaking into soft rays, deep teal fading to bright aqua near the surface, gentle bokeh, no fish, no people, no boat, no text, clean and minimal, natural underwater photography.
5. **Dusk horizon band.** Minimal seascape photograph of the Indian Ocean horizon twenty minutes after sunset, a single soft band of peach and lilac over calm dark teal water, very long exposure so the water is glassy, no islands, no boats, no birds, no text, wide empty composition, fine art photography.
6. **Woven palm texture** (key tag and chips). Macro photograph of hand-woven dried coconut palm leaf (cadjan) texture, warm natural tan and honey tones, soft diffused daylight, even lighting, flat lay straight on, sharp detail across the frame, no objects, no text.
7. **Dry sand with footprint trail** (closing section). Overhead photograph of soft dry white beach sand with a single faint line of bare footprints crossing diagonally from bottom left to top right, midday light, very soft shadows, bright cream tones, lots of negative space, no people, no objects, no water, no text, minimal natural photography.

Check every generated image at 100% for artefacts, and never present one as a photo of Embudu.

### Shot list for the real build

- The view down through the Water Villa floor window at midday.
- A guest's feet stepping from sand into the shallows on the house reef (no face).
- The sand floor of the bar at golden hour.
- A top-down drone shot of the island with the reef edge at low tide.
- The main restaurant laid for breakfast at 07:00.
- A snorkel mask resting on the beach with the reef behind.
- The staff member who runs the dolphin cruise, with their consent.

## Accessibility and motion

- **Structure:** semantic landmarks, one `h1` per page, a skip link, and rounded visible focus states.
- **Contrast:** colours were checked against WCAG AA contrast.
- **Dialogs:** the menu, booking panel, sheets and lightbox all trap focus, close with Esc and return focus to the control that opened them.
- **Reduced motion:** with `prefers-reduced-motion`, smooth scrolling is off and every scroll animation is replaced by a static, readable layout.
