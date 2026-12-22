# Abhinav Tiwary — Portfolio

Personal portfolio built with Next.js, TypeScript, and Tailwind CSS.

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run start
```

## The 3D film

The home page walks through LifeHerba in a five-storey building as you scroll. It is rendered in Blender.

- `blender/`: the set, camera and render scripts. See `blender/README.md`.
- `public/film/`: the finished frames (evening for the dark theme, `day/` for the light theme), plus credits for the 3D models.
- `content/film.ts`: captions. Titles use Redound, which has no digits or commas.
- `lib/film-frames.ts` and `components/home/Film.tsx`: the scroll player.
