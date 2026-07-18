# Lease on Life — a housing literacy game in two forms

One college town, playable from two altitudes. A cinematic landing page (looping cityscape film) routes to either mode. Static site — no accounts, no backend; everything autosaves to the browser and exports locally.

## Pages

- `index.html` — landing page with video hero and mode select
- `story.html` — **Story Mode: The Housing Odyssey** — open-world walk through one renter's life (see below)
- `city.html` — **City Mode: Maple Falls, The Ten-Year Plan** — SimCity-style housing-economics builder

## Story Mode

Two chapters (sophomore year on campus → post-graduation apartment hunt), 12 choice encounters moving money/stress/community meters, 12 insight cards (30% rule, junk fees, deposits, guarantors, studentification, zoning…), a $12M design competition, chapter reflections, a finale profile, and an exportable HTML journal.

## City Mode

A tile-based city builder where the housing market is the antagonist:

- **Build:** 24 building types across Housing / Commerce / Civic / Green / Roads. Roads auto-connect (straight/corner/T/intersection); buildings only function with road access (warning cones mark orphans). Drag-paint roads, R rotates, X bulldozes (30% refund).
- **Simulate:** monthly ticks, pause/play/fast. University enrollment rises every September; overflow students compete with workers for homes. Rent follows demand/supply pressure; cost-burden, vacancy, town–gown tension, livability, and the treasury all respond.
- **Decide:** an advisor delivers briefings (each with a housing concept) and three council policy votes — inclusionary zoning, permit streamlining, tenant protections — with real mechanical trade-offs.
- **Reflect:** a planning notebook collects briefing responses; a Trends panel charts the decade; at Year 10 a review board issues letter grades against scenario goals, prompts final reflections, and exports a full HTML report (including the trend chart).
- **Scenarios:** Enrollment Boom, Priced Out, Green Growth (each 4 goals / 10 years) + endless Sandbox.

## Assets & attribution

3D content renders procedurally from the **Open World Campus Kit** manifest (253 primitive-based models + 25 prebuilt scenes) in `js/manifest.js` — no GLB loading. Landing video: `assets/video/cityscape-loop.mp4` (from the Priced Out project repo). Three.js 0.152.2 via jsDelivr. Made with AI assistance (Anthropic Claude), directed and reviewed by a human educator.

## Run locally

```bash
python3 -m http.server 8308
```

Open http://localhost:8308. GitHub Pages–ready (`.nojekyll` included).

## For educators

Story Mode's journal and City Mode's ten-year report are the assessable artifacts. A strong pairing: play Story Mode first ("what should one renter do?"), then City Mode ("why was that so hard?") — the final report's first reflection prompt asks students to connect the two.
