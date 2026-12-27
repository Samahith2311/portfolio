# samahith's portfolio

A Next.js site, exported as static files. The hero hangs my 36 projects from my name as threads, with one mark for each day I committed. Scrolling flies through the threads, past my biggest public projects.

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
- `src/lib/threads` works out the threads, draws them, bends them and flies through them.
- `src/assets/projects` has the screenshots.

## Change the content

Edit the files in `src/data`. `npm test` checks that the commit counts still add up and that no private project has a code link.
