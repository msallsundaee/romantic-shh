# For you

A 3D rose that grows, unfolds and blooms, with a few words tucked inside it.

## Make it yours

Every word on the site is in **`src/content.ts`**: the opening line, the notes that appear
when the flower is touched, and the letter. Edit that one file.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

While editing, `http://localhost:3000/?t=30` skips straight to the open flower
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
  content.ts              every word on the site
  app/                    layout, fonts, page, global styles
  components/
    Experience.tsx        the flow: opening → bloom → notes → letter
    ui/                   the opening screen, the caption, the letter
    scene/                the 3D scene
      Scene.tsx           canvas, camera, light
      Rose.tsx            the plant and its bloom timeline
      DriftingPetals.tsx  the loose petals in the background
      materials.ts        petal and leaf materials, and their colour
      sheetGeometry.ts    turns the maths below into a mesh
  lib/rose/
    sheets.ts             the engine: a surface that cups, rolls and bends
    anatomy.ts            this rose: every petal, sepal and leaflet, closed and open
    rose.check.mjs        self-check, `npm run check`
```

The flower is not a model file. Each of its 36 petals is generated from a closed and an
open pose in `anatomy.ts`, and the bloom is the blend between them. To change its shape,
timing or colour, the places to look are `anatomy.ts` (shape), the timeline at the top of
`Rose.tsx` (timing) and `paintPetal` in `materials.ts` (colour).
