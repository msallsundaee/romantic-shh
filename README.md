# For you

A wrapped bouquet that waits in the dark as buds. Hold to open it and it blooms: seventeen
flowers, each holding its own note. Find seven and a letter unlocks; find them all and the
sky answers.

## Make it yours

Every word on the site is in **`src/content.ts`**: the landing lines, the seventeen notes
(one per flower) and the letter. Edit that one file.

To change the flowers themselves, edit the list at the top of
**`src/lib/flowers/bouquet.ts`**: one line per stem, saying what it is, its colour and
its size. A flower that holds a note has an `id`; add the id to `src/lib/flowers/ids.ts`
and its note to `src/content.ts`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

While editing, `http://localhost:3000/?t=30` skips straight to the open bouquet
(development only).

## Put it online (Netlify)

The site builds to plain static files, so there is nothing to configure:

- **From a Git repo:** connect the repo in Netlify. `netlify.toml` already sets the
  build command (`npm run build`) and the publish folder (`out`).
- **Without Git:** run `npm run build`, then drag the `out` folder onto
  <https://app.netlify.com/drop>.

## Where things live

```
src/
  content.ts                every word on the site
  app/                      layout, fonts, page, global styles
  components/
    Experience.tsx          the flow: landing → bouquet → notes → letter
    ui/                     the landing screen, caption and progress, note tags, the letter
    scene/                  everything drawn in 3D
      Scene.tsx             canvas, light (it comes up as the landing control is held)
      Rig.tsx, zoom.ts      camera: frames the bouquet on any screen; pinch and scroll zoom
      Bouquet.tsx           the flowers and their timeline; which flower was tapped
      Wrap.tsx, Ribbon.tsx  the paper cone and the bow
      materials.ts          petal, leaf, stem, paper and satin
      sheetGeometry.ts      turns the maths below into a mesh
      signals.ts            values the interface hands to the scene each frame
      atmosphere/           the night: stars, fireflies, drifting petals, shooting stars,
                            and the bursts when a flower is tapped
  lib/flowers/
    sheets.ts               the engine: a surface that cups, rolls and bends
    species/                rose and peony, tulip, daisy and dahlia, lily, lavender,
                            eucalyptus and blossom
    greenery.ts             leaves
    bouquet.ts              the arrangement: which flowers, and where
    ids.ts                  the seventeen flowers that hold a note
    flowers.check.mjs       self-check, `npm run check`
```

Nothing here is a model file. Every petal, leaf and fold of paper is generated from a
closed and an open pose, and a bloom is the blend between them. To change a flower's
shape or colour, look in its file under `species/`; for timing, the timeline at the top of
`Bouquet.tsx`.
