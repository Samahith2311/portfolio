# samahith's portfolio

A Next.js site, exported as static files. The hero draws my 36 projects as threads: in the light theme they are being sorted, in the dark theme they are my commit graph.

## Run it

```
npm install
npm run dev
```

It needs Node 22.18 or newer.

## Check it

```
npm run lint
npm run typecheck
npm test
npm run build
```

## Where things are

- `src/data` holds the content: projects, commit messages, badges, journey, streak.
- `src/components/sections` has one component per section.
- `src/lib/threads` records the sorts and draws the hero.
- `src/assets/projects` has the screenshots.

## Change the content

Edit the files in `src/data`. `npm test` checks that the commit counts still add up and that no private project has a code link.
