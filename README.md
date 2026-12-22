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

The home page follows one LifeHerba booking through a five-storey building as you scroll.

- `content/film.ts`: captions. Titles use Redound, which has no digits or commas.
- `lib/film-scene.ts`: the set, lights, camera shots and animation, all modelled in code with three.js.
- `components/home/Film.tsx`: scroll position, autoplay, the lift panel and fallbacks.
