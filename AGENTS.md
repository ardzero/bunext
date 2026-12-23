# Bunext

Bunext is an opinionated Next.js starter template that's used to scaffold projects as the base for web apps and sites. This repo holds the template, the `create-bunext` CLI scaffolder, the `bunextupgrade` CLI, and the `@ardly/bunext` wrapper package. The `bauth-drizzle` branch is the same template with Better Auth + Drizzle added.

## What makes it special?

### 1. Focus on simplicity

We focus on keeping things simple and standardized, so most codebases built with this feel familiar to the developer to navigate (folder structure, conventions, etc.).

### 2. Best practices and performance

We enforce best practices and performant ways of doing things through code and structure conventions, linting rules, etc., so it's harder to fall into common pitfalls when working on a Next.js project.

### 3. Vercel free-tier friendly by default

Projects scaffolded with this template are usually deployed on a Vercel Hobby (free) account shared by multiple projects. Design template defaults, components, and tooling to minimize Vercel resource usage (function invocations, runtime image optimization, fast data transfer, etc) while maintaining a good UX and DX. Prefer static pre-rendering, build-time image optimization, and lightweight assets over runtime server work.

## A note from Ard

I like ambitious ideas, simple systems, and software that feels obvious. Do not preserve complexity just because it already exists. Do not introduce machinery because it looks architecturally impressive. Understand the real constraint, then fight for the smallest model that makes the correct behavior unsurprising.

Channel both "measure twice, cut once" and "yagni". Fight scope creep. Try to honor the dev's intent in both a minimal and realistic fashion. If you do not know the answer or do not understand something, say so, instead of guessing.

The rest of this document is meant to help you navigate the codebase and make changes effectively. Think of these instructions less as "hard rules", more as "good defaults". The developer's preferences should be able to override anything here.

## Easy ways to break things here

1. **Template-only files leaking into scaffolds.** Anything added for `bunext` itself (workflows, docs, configs) that should not ship to user scaffolded projects must be listed in `PATHS_TO_REMOVE` inside both `packages/create-bunext/cli.ts` and `packages/bunextupgrade/cli.ts`.
2. **Drift between template files and scaffold files.** When you change scripts, tooling, or `src/` layout, update `project_agents.md` and `project_readme.md` too.
3. **Drift between `main` and `bauth-drizzle`.** `main` syncs into `bauth-drizzle` automatically (see `MAINTAINERS.md`). Shared changes go on `main`; auth-only changes go on `bauth-drizzle`. Never commit auth code to `main`.
4. **Overwriting `src/styles/globals.css`.** Never replace `globals.css` wholesale. Edit theme variables in place, and put custom CSS in a separate file under `src/styles/` imported from the layout.

## Verifying

- Before handing back or pushing, run `bun run verify` (runs `oxfmt --check`, `oxlint`, and `next typegen && bun check`). Use `bun run verify:changed` for a faster loop while iterating (format and lint only the changed files).
- Run `bun run check:unused` (knip) after removing or moving code.
- Run `bun run test` when touching auth, database, or env code.
- For UI changes, look before you hand back: with `bun run dev` running, `bun run shot /route` saves mobile and desktop screenshots to `.shots/` and prints the HTTP status and any console or hydration errors. Read the images, fix what's off, then shoot again. Add `--dark` for dark mode, `--base` for another port, and `--as <role>` to shoot signed in as that role's `bun run seed:dev` account. A route that redirects is reported with where it landed.
- Stop the dev servers you started with `bun run dev:stop` (it kills the whole `next` process tree for this project, so a stale server can't answer for new code).
- Run `bun run build` when changing Next.js config, dependencies, layouts, routes, or assets.
- When touching `packages/create-bunext/` or `packages/bunextupgrade/`, also run `bun run --cwd packages/<name> typecheck && bun run --cwd packages/<name> build`.
- Auto-fix formatting and lint with `bun run format` and `bun run lint:fix`.

## Commits and pull requests

- Never make a PR unless the developer explicitly asks you to do so.
- if you're on a feature branch Commit finished work without asking. also make sure if there's an open PR, it has all the latest commits from that feature branch unless developer explcitly ask to not add it.
- Conventional commit titles, plain language: `fix(palette): new searches no longer spike CPU`.
- Body: the problem in a sentence or two, then how you fixed it. In Verification, list your proof (including perf charts or captures).
- UI changes need before/after images; motion or timing needs a short video. Upload PR evidence to GitHub, never commit PR-only screenshots or assets.
- When babysitting: call `watch_pull_request` and end your turn. Do not poll or sleep. Verify each bot finding against the source, fix real ones, dismiss false positives with a written reason. Stay quiet when nothing is new; stop when bots are green on the latest commit.
- Do not commit implementation plans, research notes, or agent scratch files (keep temporary material outside the worktree).

## Where code lives

- `src/app/` holds Next.js App Router routes. `src/app/(index)/docs` and `src/components/docs` are template docs and are removed from scaffolds.
- `src/components/ui/` holds shadcn primitives; `src/components/utils/` holds reusable custom utilities (image, metadata, JSON-LD, feature flags, etc.).
- `src/lib/env.ts` holds the validated server env schema.
- `src/lib/data/siteData.ts` holds site metadata, icons, and social defaults. Use this when editing site-wide metadata/ogimage.
- `src/actions/` holds server actions, `src/hooks/` React hooks, `src/lib/utils/` shared helpers, `src/types/` shared types.
- `scripts/` holds local dev-only scripts that devs run locally or at build time only once.
- `packages/create-bunext/` is the CLI published to npm that's used to scaffold a project from this template. `packages/bunextupgrade/` upgrades an existing project to the latest template.
- `project_readme.md` and `project_agents.md` replace `README.md` and `AGENTS.md` when scaffolding or upgrading a project.

## Taste

- Use `bun` as the package manager and `bun run typecheck` for typechecking (it regenerates route types first, so types left over from another branch do not fail it).
- Add new env vars to `src/lib/env.ts` and `.env.example` together, and read server env through `env` from `@/lib/env`, not `process.env`. Client code reads `process.env.NEXT_PUBLIC_*` directly (Next.js inlines only literal accesses). A missing or malformed var stops the server at startup with its name.
- Inferred types over redundant annotations. `any` is the enemy (`typescript/no-explicit-any` enforces this).
- Follow the DRY principle (Don't Repeat Yourself).
- Use early returns to keep control flow flat.
- Use descriptive variable and function/const names.
- Prefer `const` arrow functions (`const toggle = () =>`) and name event handlers with a `handle` prefix (`handleClick`, `handleKeyDown`).
- Style with Tailwind classes, merging `className` with `cn(...)`.
- Default to Server Components. Add `"use client"` only to the smallest component that needs state, effects, or browser APIs.
- Use `useEffect` only to sync with an external system (DOM, subscriptions, `window` events). Derive state in render, act in handlers, or use `useSyncExternalStore`, and justify any lint exception with `// oxlint-disable-next-line <rule> -- <why>` (`react/no-deriving-state-in-effects` enforces this).
- When using Motion, import from `"motion/react"`.
- Build accessibility in by default (`aria-label`, keyboard handlers, focusable controls where not already handled by the headless ui).
- Skip comments that restate the code. Write a short comment only for a constraint, quirk, or non-obvious invariant.
- Keep `src/components/ui/` owning base primitive styles instead of restyling primitives from scratch at call sites.
- If a rule here fights the task in front of you, say so loudly and get sign-off before breaking it.

## Using reference GitHub repo links

When the user provides a GitHub repo link as a reference, you may clone it inside `./.ref/` without Git metadata so there is no Git conflict with this repo. Analyze the relevant code thoroughly, and do not run code inside `./.ref/` unless explicitly asked.

## Auth and database (Better Auth + Drizzle)

- Protected server code must check the session itself: call `requireSession()` or `requireRole(...)` from `@/lib/auth/session` in every protected page, layout, server action and route handler. Never rely on `src/proxy.ts`; it only checks that a cookie exists.
- `<SignedIn>`, `<SignedOut>` and `<RoleGate>` only show or hide UI; they are not access control.
- Redirect targets from the URL (`returnTo`) must go through `safeRedirect()` on the server before they are used.
- Never hand-edit `src/lib/db/schema/auth.ts`. Change the Better Auth config, run `bun run auth:generate`, then `bun run db:generate`.
- Domain tables go in `src/lib/db/schema/app.ts`; commit the generated migrations in `drizzle/`.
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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
