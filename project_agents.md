# ?{project-name}

<!-- Describe what this app does, who it is for. If it's a demo project, say so here (see "Auth and database"). -->

## What makes it special?

<!-- Describe 2-3 core things that are unique about the project. -->

## A note from Ard

I like ambitious ideas, simple systems, and software that feels obvious. Do not preserve complexity just because it already exists. Do not introduce machinery because it looks architecturally impressive. Understand the real constraint, then fight for the smallest model that makes the correct behavior unsurprising.

Channel both "measure twice, cut once" and "yagni". Fight scope creep. Try to honor the dev's intent in both a minimal and realistic fashion. If you do not know the answer or do not understand something, say so, instead of guessing.

The rest of this document is meant to help you navigate the codebase and make changes effectively. Think of these instructions less as "hard rules", more as "good defaults". The developer's preferences should be able to override anything here.

## Hosting & resource constraints

- This is hosted on a Vercel Hobby account shared by multiple projects. Aim to minimize Vercel and external/DB resource usage (function invocations, runtime image optimization, fast data transfer, bandwidth) for every feature while maintaining a good UX and DX.
- Prefer static pre-rendering, build-time image optimization, caching, and small payloads over runtime server work unless a feature truly needs it.
- Guard against spam, DDoS, and abuse on any public endpoint or server-backed feature: never expose open proxies or unrestricted remote image optimization (strictly allowlist `images.remotePatterns` if remote optimization is needed), validate and bound request inputs/sizes, and put rate limiting or bot protection on any route handler, server action, or form that triggers functions, emails, or DB writes.

## Design rules

<!-- The page or component to copy for new UI, spacing scale, shared styles to reuse (panels, menus, cards), copy tone. Agents follow this instead of guessing. -->

## Verifying

- Before handing back or pushing, run `bun run verify` (runs `oxfmt --check`, `oxlint`, and `next typegen && bun check`). Use `bun run verify:changed` for a faster loop while iterating (format and lint only the changed files).
- Run `bun run check:unused` (knip) after removing or moving code.
- Run `bun run test` when touching auth, database, or env code.
- For UI changes, look before you hand back: with `bun run dev` running, `bun run shot /route` saves mobile and desktop screenshots to `.shots/` and prints the HTTP status and any console or hydration errors. Read the images, fix what's off, then shoot again. Add `--dark` for dark mode, `--base` for another port, and `--as <role>` to shoot signed in as that role's `bun run seed:dev` account (it signs in through the dev server and reuses the saved session in `.shots/auth/`). A route that redirects is reported with where it landed.
- Stop the dev servers you started with `bun run dev:stop` (it kills the whole `next` process tree for this project, so a stale server can't answer for new code).
- Run `bun run build` when changing Next.js config, dependencies, layouts, routes, or assets.
- Auto-fix formatting and lint with `bun run format` and `bun run lint:fix`.

## Commits and pull requests

- Never make a PR unless the developer explicitly asks you to do so.
- if you're on a feature branch Commit finished work without asking make a open PR has all things from that feature branc unless developer explcitly ask to not add it.
- Conventional commit titles, plain language: `fix(palette): new searches no longer spike CPU`.
- Body: the problem in a sentence or two, then how you fixed it. In Verification, list your proof (including perf charts or captures).
- UI changes need before/after images; motion or timing needs a short video. Upload PR evidence to GitHub, never commit PR-only screenshots or assets.
- When babysitting: call `watch_pull_request` and end your turn. Do not poll or sleep. Verify each bot finding against the source, fix real ones, dismiss false positives with a written reason. Stay quiet when nothing is new; stop when bots are green on the latest commit.
- Do not commit implementation plans, research notes, or agent scratch files (keep temporary material outside the worktree).

## Where code lives

- `src/app/` holds Next.js App Router routes.
- `src/components/ui/` holds shadcn primitives; `src/components/utils/` holds reusable custom utilities (image, metadata, JSON-LD, feature flags, etc.).
- `src/lib/env.ts` holds the validated server env schema.
- `src/lib/data/siteData.ts` holds site metadata, icons, and social defaults. Use this when editing site-wide metadata/ogimage.
- `src/actions/` holds server actions, `src/hooks/` React hooks, `src/lib/utils/` shared helpers, `src/types/` shared types.
- `scripts/` holds local dev-only scripts that devs run locally or at build time only once.

## Taste

- Use `bun` as the package manager and `bun run typecheck` for typechecking (it regenerates route types first, so types left over from another branch do not fail it).
- Add new env vars to `src/lib/env.ts` and `.env.example` together, and read server env through `env` from `@/lib/env`, not `process.env`. Client code reads `process.env.NEXT_PUBLIC_*` directly (Next.js inlines only literal accesses). A missing or malformed var stops the server at startup with its name.
- Inferred types over redundant annotations. `any` is the enemy (`typescript/no-explicit-any` enforces this).
- Follow the DRY principle (Don't Repeat Yourself).
- Use early returns to keep control flow flat.
- Use descriptive variable and function/const names.
- Prefer `const` arrow functions (`const toggle = () =>`) and name event handlers with a `handle` prefix (`handleClick`, `handleKeyDown`).
- Style with Tailwind classes, merging `className` with `cn(...)`.
- Never replace `src/styles/globals.css` wholesale. Edit theme variables in place, and put custom CSS in a separate file under `src/styles/` imported from the layout.
- Default to Server Components. Add `"use client"` only to the smallest component that needs state, effects, or browser APIs.
- Use `useEffect` only to sync with an external system (DOM, subscriptions, `window` events). Derive state in render, act in handlers, or use `useSyncExternalStore`, and justify any lint exception with `// oxlint-disable-next-line <rule> -- <why>` (`react/no-deriving-state-in-effects` enforces this).
- When using Motion, import from `"motion/react"`.
- Build accessibility in by default (`aria-label`, keyboard handlers, focusable controls where not already handled by the headless ui).
- Skip comments that restate the code. Write a short comment only for a constraint, quirk, or non-obvious invariant.
- Keep `src/components/ui/` owning base primitive styles instead of restyling primitives from scratch at call sites.
- If a rule here fights the task in front of you, say so loudly and get sign-off before breaking it.

## Auth and database (Better Auth + Drizzle)

- Protected server code must check the session itself: call `requireSession()` or `requireRole(...)` from `@/lib/auth/session` in every protected page, layout, server action and route handler. Never rely on `src/proxy.ts`; it only checks that a cookie exists.
- `<SignedIn>`, `<SignedOut>` and `<RoleGate>` only show or hide UI; they are not access control.
- Redirect targets from the URL (`returnTo`) must go through `safeRedirect()` on the server before they are used.
- Never hand-edit `src/lib/db/schema/auth.ts`. Change the Better Auth config, run `bun run auth:generate`, then `bun run db:generate`.
- Domain tables go in `src/lib/db/schema/app.ts`; commit the generated migrations in `drizzle/`.
- To test signed-in pages, run `bun run seed:dev` and sign in as `<role>@example.test` (one account per role in `roles.ts`, password `SEED_PASSWORD` or `password1234`). It only runs against a local database; on a demo project you may pass `--remote`.
- When a page or query fails with a missing table or column, run `bun run db:status` (read-only) before changing code: it lists the migrations the database hasn't applied.
- If this is a demo project, the developer has given explicit permission to run any database migrations you need (`bun run db:migrate`) against the configured database. Never delete the database outright. Otherwise, ask before migrating any database that isn't local.
- Only `src/lib/db/index.ts` imports the database driver (`postgres`). Everything else imports `db` from `@/lib/db` (`scripts/setup.ts` is the exception: it runs before the env is complete).
- Read env through `@/lib/env` (zod-validated, server-only). Add new variables there and to `.env.example`.
- Roles live in `src/lib/auth/roles.ts`; give a new role permissions in `rolePermissions` in `src/lib/auth/auth.ts`.
- Auth UI lives in `src/components/auth` and follows the shadcn composition style: small parts, `data-slot`, `className` merged with `cn`, native props spread.

## Deploying (Vercel)

The full guide is the "Deploying to Vercel" section of the project readme. When asked to deploy or set Vercel env:

- Use `bun run setup:vercel` (interactive; needs the Vercel CLI). To set variables yourself use `vercel env add`, and never print secret values.
- Set `BETTER_AUTH_SECRET`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and either `RESEND_API_KEY` + `MAIL_FROM` or `ALLOW_NO_MAILER=true`, for **both** Preview and Production (previews run with `NODE_ENV=production` and return 500 without them). Use a new secret per environment.
- Leave `BETTER_AUTH_URL` unset on Vercel unless the canonical domain differs from the project's production domain; it must be https. Never copy `http://localhost:3000` from `.env.local`.
- Migrate the target database before deploying: `DATABASE_URL_UNPOOLED="<direct url>" bun run db:migrate`.
- Env changes only apply to new deployments; redeploy after changing them.
- Tell the user what you can't do for them: register `https://<branch or production url>/api/auth/callback/<provider>` with each OAuth provider, turn off Deployment Protection for previews if outside testers need access, and verify a Resend domain (`onboarding@resend.dev` only delivers to the Resend account owner).

## Using reference GitHub repo links

When the user provides a GitHub repo link as a reference, you may clone it inside `./.ref/` without Git metadata so there is no Git conflict with this repo. Analyze the relevant code thoroughly, and do not run code inside `./.ref/` unless explicitly asked.
