[![?{project-name}](?{repo-link}/blob/main/public/?{og-image-path})](?{repo-link})

# ?{project-name}

A Next.js website built on top of the [bunext](https://bunext.ardzero.com/) starter kit.

### Project Repo: [?{project-name}](?{repo-link})

## Running locally

> Requires `bun` or `nodejs` installed and up to date

Go to the `root` folder where `package.json` exists.

```bash
# Using bun
bun install

# Using npm
npm install
```

### Then

```bash
# or
bun run dev

# Using npm
npm run dev
```

#### Command list

| Command                  | Action                                                   |
| :----------------------- | :------------------------------------------------------- |
| `bun run dev`            | Starts local dev server at `localhost:3000`              |
| `bun run dev:stop`       | Stop this project's dev and start servers                |
| `bun run build`          | Build your production app to `./.next/`                  |
| `bun run start`          | Start the production server (run after build)            |
| `bun run preview`        | Build and start the production server locally            |
| `bun run verify`         | Run format check, lint, and typecheck in one command     |
| `bun run verify:changed` | Same as `verify`, but format and lint only changed files |
| `bun run format`         | Format files with Oxfmt                                  |
| `bun run lint`           | Lint files with Oxlint (`lint:fix` to auto-fix)          |
| `bun run typecheck`      | Generate route types, then run `bun check`               |
| `bun run check:unused`   | Check for unused files, exports, and dependencies        |
| `bun run shot /route`    | Screenshot a route (mobile + desktop) and report errors  |

> just replace `bun` with `npm` if you're using npm

## Deploying on Vercel

The default `ignoreCommand` in `vercel.json` skips documentation-only pushes,
`[skip deploy]` commits, routine Renovate and all Dependabot preview branches, and routine Renovate or
GitHub Actions updates when the deployed commit is at most seven days old.
GitHub Actions commits that generate app content can also be skipped by this rule.
Security updates, lockfile maintenance, and Dependabot merges can deploy on
branches eligible for deployment. Remove `ignoreCommand` to use the project's Vercel build settings instead.

## Images

Use `Image` from `@/components/utils/image` for automatic dimensions without
Sharp. Use `BlurImage` from `@/components/utils/blur-image` when you need a
server-generated blur placeholder. If you previously used the template's
`<Image placeholder="blur" />` without a `blurDataURL`, switch to `BlurImage`.
Standard `next/image` blur data still works with `Image`. Pass explicit dimensions
for SVGs without declared dimensions or when their physical units need specific
pixel sizing.

On Vercel, give a page that renders `BlurImage` a distinct function configuration,
such as `export const maxDuration = 15` in that page when the other pages use a
different duration. Without it, every page Vercel groups with the blur page
carries the same roughly 18 MB Sharp bundle.

The OG helper renders with Geist and resvg. For missing glyphs it fetches Noto
font subsets and Twemoji assets as needed.

Vercel handles standard `next/image` optimization. Self-hosted and standalone
builds keep Sharp for the Next.js image optimizer.

## Tech Stack

- [Next.js 16](https://nextjs.org/)
- [React 19](https://react.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Radix UI Primitives](https://www.radix-ui.com/primitives)
- [Shadcn](https://ui.shadcn.com/) components
- Tailwind CSS animations using [tailwindcss-motion](https://docs.rombo.co/tailwind)
- [Motion react](https://motion.dev/docs/react) (animation lib)
- [Oxfmt](https://oxc.rs/docs/guide/usage/formatter) for formatting with built-in Tailwind CSS class sorting
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) for linting
- [Knip](https://knip.dev/) for finding unused files, exports, and dependencies

## Config

- Data `src/lib/data/*`
- Metadata config `src/lib/data/siteData.ts`
- Types `src/types/*`

## Socials

- Website: [ardastroid.com](https://ardastroid.com)
- Email: [hello@ardastroid.com](mailto:hello@ardastroid.com)
- GitHub: [@ardzero](https://github.com/ardzero)

## License

MIT License

Copyright (c) 2026 Ard Astroid / Farhan Ashhab Nur

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
