[![?{project-name}](?{repo-link}/blob/main/public/?{og-image-path})](?{repo-link})

# ?{project-name}

A Next.js website built on top of the [bunext](https://bunext.ardzero.com/) starter kit.

### Project Repo: [?{project-name}](?{repo-link})

## Quick start

> Requires [Bun](https://bun.sh) and an empty Postgres database ([Neon](https://neon.tech) works out of the box).

```bash
bun install
# creates .env.local, generates BETTER_AUTH_SECRET, asks for DATABASE_URL and
# your admin email, tests the connection and migrates. Safe to run again.
bun run setup
bun run dev
```

Open [localhost:3000](http://localhost:3000), create an account, and you're in. Email and password sign-in works with nothing else configured. In development, auth emails (verification, password reset, magic link) are printed to the terminal.

#### Command list

| Command                          | Action                                                             |
| :------------------------------- | :----------------------------------------------------------------- |
| `bun run dev`                    | Start the dev server at `localhost:3000`                           |
| `bun run dev:stop`               | Stop this project's dev and start servers                          |
| `bun run build`                  | Production build                                                   |
| `bun run start`                  | Serve the production build                                         |
| `bun run setup`                  | Create `.env.local`, generate the secret, check the DB, migrate    |
| `bun run setup:vercel`           | Push the secret, database and mail settings to Vercel; migrate     |
| `bun run db:generate`            | Create a migration from schema changes in `src/lib/db/schema`      |
| `bun run db:migrate`             | Apply pending migrations                                           |
| `bun run db:status`              | Show applied and pending migrations (read-only)                    |
| `bun run db:studio`              | Browse the database with Drizzle Studio                            |
| `bun run auth:generate`          | Regenerate `src/lib/db/schema/auth.ts` after changing auth plugins |
| `bun run seed:admin`             | Promote the user with `ADMIN_EMAIL` to admin                       |
| `bun run seed:dev`               | Create `<role>@example.test` dev accounts (local DB only)          |
| `bun run test`                   | Run the tests (loads `.env.local`; bare `bun test` does not work)  |
| `bun run verify`                 | Format check, lint, and typecheck in one command                   |
| `bun run verify:changed`         | Same as `verify`, but format and lint only changed files           |
| `bun run format`                 | Format files with Oxfmt                                            |
| `bun run lint`                   | Lint files with Oxlint (`lint:fix` to auto-fix)                    |
| `bun run typecheck`              | Generate route types, then run `bun check`                         |
| `bun run check:unused`           | Check for unused files, exports, and dependencies                  |
| `bun run shot /route`            | Screenshot a route (mobile + desktop) and report errors            |
| `bun run shot /route --as admin` | Same, signed in as a `seed:dev` account                            |

## Environment variables

Set them in `.env.local` locally and in your host's settings in production. `.env.example` lists them all.

| Variable                                     | Required      | Purpose                                                                                                                                                                                                  |
| :------------------------------------------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                         | yes           | Signs sessions and encrypts stored provider tokens. 32+ characters, keep it stable (`openssl rand -base64 32`); changing it signs everyone out and users must reconnect their providers                  |
| `BETTER_AUTH_URL`                            | in production | Canonical URL, e.g. `https://example.com`; must be https in production (http only for localhost). On Vercel it can be left out: production uses the project's production domain, previews the branch URL |
| `DATABASE_URL`                               | yes           | Runtime connection, pooled where available                                                                                                                                                               |
| `DATABASE_URL_UNPOOLED`                      | no            | Direct connection for migrations; falls back to `DATABASE_URL`                                                                                                                                           |
| `ADMIN_EMAIL`                                | no            | Used by `bun run setup` and `bun run seed:admin`                                                                                                                                                         |
| `SEED_PASSWORD`                              | no            | Password for `bun run seed:dev` accounts (8+ characters); defaults to `password1234`                                                                                                                     |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`   | no            | Enables Google sign-in                                                                                                                                                                                   |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | no            | Enables Discord sign-in                                                                                                                                                                                  |
| `RESEND_API_KEY`, `MAIL_FROM`                | in production | Sends real email through [Resend](https://resend.com). Turns on required email verification, password reset and magic links in production                                                                |
| `ALLOW_NO_MAILER`                            | no            | `true` lets production start without the two above (see below)                                                                                                                                           |

When a user whose email isn't verified yet signs in with a magic link, Better Auth removes the sign-in methods they added before proving the address (password, linked providers) and signs out their other sessions. This prevents account pre-hijacking. They can set a password again with "Forgot password?".

Each connected provider's profile picture is saved (`provider_avatar` table). A new user gets their provider's picture; a user who already has one keeps it and can switch in the settings dialog. Upgrading an existing install needs `bun run db:migrate` for this table.

Production refuses to start without a mailer, unless `ALLOW_NO_MAILER=true`. With it, no email is ever sent or logged: sign-up doesn't require verification (so the sign-up form reveals whether an address is registered), and password reset and magic links are turned off. In development, emails are printed to the terminal.

Security defaults: magic-link tokens are stored hashed, mail is limited to 5 emails per address per 15 minutes in production (on top of Better Auth's per-IP limits; anyone can use up an address's quota, which delays that user's own emails for up to 15 minutes), and password sign-in has separate limits that never touch the mail quota: 5 attempts per address and IP and 20 per address across all IPs, per 15 minutes. Hitting the per-address cap blocks password sign-in for that address until the window ends, while magic links and password reset keep working. Provider access and refresh tokens are encrypted at rest with `BETTER_AUTH_SECRET`, and Better Auth's browser-facing token endpoints (`/get-access-token`, `/refresh-token`, `/account-info`) are turned off; server code reads tokens with `auth.api.getAccessToken`. Every response carries anti-framing, `nosniff`, referrer and (in production) HSTS headers (without `includeSubDomains`; add it once every subdomain serves HTTPS) from `next.config.ts`. Signing in with a provider whose email matches an existing account links it only when both the provider and the account have verified that email; otherwise the user signs in another way and connects the provider from the settings dialog.

## Authentication

Built with [Better Auth](https://www.better-auth.com) and [Drizzle](https://orm.drizzle.team) on Postgres.

- Email and password, magic links, Google and Discord (each provider is enabled only when both of its keys are set)
- Roles `user` (default) and `admin`, with an admin user list at `/admin`. Through Better Auth's admin API, admins can list and view users, ban or unban them and revoke their sessions; impersonation, role changes, deleting users and setting their password or email are not granted (see `adminAc` in `src/lib/auth/auth.ts`)
- Settings dialog (open from the account menu, or with `?settings=profile|sign-in|devices|delete` on any page with a `<UserButton>`): profile, profile picture (pick one from any connected provider, or refresh it), password, connected accounts, active sessions
- Protected area under `src/app/(app)`; auth pages under `src/app/(auth)`

### Protecting pages and actions

`src/proxy.ts` only checks that a session cookie exists, so it can redirect quickly. **Always** check on the server:

```tsx
import { requireRole, requireSession } from "@/lib/auth/session";

const Page = async () => {
	const { user } = await requireSession(); // redirects to /sign-in when signed out
	// ...
};

const AdminPage = async () => {
	await requireRole("admin"); // redirects to /dashboard for other roles
	// ...
};
```

To show or hide UI, use `<SignedIn>`, `<SignedOut>` and `<RoleGate role="admin">` from `src/components/auth`.

### Google

1. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** (application type: Web application).
2. Authorized JavaScript origins: `http://localhost:3000` and your production URL.
3. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your-domain>/api/auth/callback/google`
4. Copy the client ID and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the dev server.

### Discord

1. In the [Discord developer portal](https://discord.com/developers/applications), create an application and open **OAuth2**.
2. Add the redirects:
   - `http://localhost:3000/api/auth/callback/discord`
   - `https://<your-domain>/api/auth/callback/discord`
3. Copy the client ID and secret into `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`, then restart the dev server.

`bun run setup` prints these callback URLs for localhost and for `BETTER_AUTH_URL`.

### First admin

1. Sign up with the address you want to be admin. `bun run setup` asks for it and saves it as `ADMIN_EMAIL`; otherwise set it in `.env.local`.
2. Run `bun run seed:admin` (or `bun run setup` again), then reload.

With a mailer configured, an account whose email isn't verified is refused, since anyone can sign up with an address they don't own. The account's sign-up date is always printed so you can check it's yours.

### Dev accounts

`bun run seed:dev` creates a verified account for every role in `src/lib/auth/roles.ts` (`user@example.test`, `admin@example.test`) with the password `SEED_PASSWORD` (default `password1234`). Re-running it resets their role and password. `bun run shot /route --as admin` screenshots a page signed in as one of them (through `bun run shot:login`, which saves the session in `.shots/auth/`). It refuses `NODE_ENV=production` and any non-local `DATABASE_URL`; pass `--remote` only for a demo or throwaway database.

### Adding a provider

1. Add its id to `PROVIDER_IDS` in `src/lib/auth/provider-ids.ts`.
2. Add an entry with its env vars in `src/lib/auth/providers.ts` and the vars to `src/lib/env.ts` and `.env.example`.
3. Add its icon to `PROVIDER_ICONS` in `src/components/auth/social-buttons.tsx`.

Any [provider Better Auth supports](https://www.better-auth.com/docs/concepts/oauth) works the same way. The buttons appear automatically once the keys are set.

### Adding a role

1. Add it to `ROLES` in `src/lib/auth/roles.ts`.
2. Give it admin-plugin permissions in `rolePermissions` in `src/lib/auth/auth.ts`, for example `editor: accessControl.newRole({ user: ["list"] })`. TypeScript flags the missing entry.
3. Use it with `requireRole("editor")` or `<RoleGate role="editor">`. Assign it with `auth.api.setRole()` from server code.

### Switching Postgres provider

The app only needs a Postgres connection string. Point `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`, if your provider gives you a direct URL) at the new database, then run `bun run db:migrate`. The driver runs with `prepare: false`, so transaction poolers (Neon, Supabase, PgBouncer) work as they are.

### Database changes

- Your tables go in `src/lib/db/schema/app.ts`. Run `bun run db:generate`, then `bun run db:migrate`, and commit the files in `drizzle/`.
- Never edit `src/lib/db/schema/auth.ts` by hand. After changing auth plugins, run `bun run auth:generate`, then `bun run db:generate`.

## Deploying to Vercel

Preview deployments run as production, so they need the same variables as production; without them every request returns a 500.

1. Push the repository and import it in Vercel.
2. Run `bun run setup:vercel` (or answer yes at the end of `bun run setup`). For Preview and Production it sets a separate `BETTER_AUTH_SECRET`, asks for the database URL (use a separate database or Neon branch for previews) and migrates it, and asks for Resend settings (Enter sets `ALLOW_NO_MAILER=true`). It never overwrites a variable that's already set. Needs the [Vercel CLI](https://vercel.com/docs/cli).
   To set them by hand instead, add `BETTER_AUTH_SECRET`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `RESEND_API_KEY` and `MAIL_FROM` (or `ALLOW_NO_MAILER=true`) to **both** Preview and Production. The Neon integration in the Vercel Marketplace can set the database URLs for you. `BETTER_AUTH_URL` is optional on Vercel; set it (https) if your canonical domain isn't the project's production domain.
3. **Run migrations against the production database before the first deploy** (and after every schema change; `setup:vercel` does it for databases you enter there):

   ```bash
   DATABASE_URL_UNPOOLED="<production direct url>" bun run db:migrate
   ```

4. Deploy, then register the production callback URLs with Google and Discord.
5. For production email (verification, password reset and magic links), verify a domain in Resend before setting `RESEND_API_KEY` and `MAIL_FROM`.

### Before you deploy

- **Don't paste `.env.local` into Vercel as-is.** Its `BETTER_AUTH_URL=http://localhost:3000` fails validation in production (https is required), so leave `BETTER_AUTH_URL` out. Your local `BETTER_AUTH_SECRET` is better replaced with a new one per environment, which `setup:vercel` does for you.
- **Previews need the stable branch URL.** Without `BETTER_AUTH_URL`, previews use the branch URL (`https://<project>-git-<branch>-<team>.vercel.app`) for email links and OAuth callbacks. Open previews through that URL: on a per-deployment URL (`<project>-<hash>-<team>.vercel.app`), email and password sign-in works, but OAuth fails because the callback lands on the branch URL, which can't see the sign-in cookie.
- **Register preview callbacks too.** Google and Discord only accept exact redirect URIs, so add `https://<branch url>/api/auth/callback/<provider>` (and, for Google, the branch URL as an authorized JavaScript origin) for every branch you test OAuth on.
- **Deployment Protection.** Vercel puts a Vercel login in front of previews by default, so testers without access to your team are blocked. Turn it off for previews (Project → Settings → Deployment Protection), or share a link from the deployment's Share button.
- **Resend's test sender only reaches you.** With `MAIL_FROM` set to `onboarding@resend.dev`, Resend only delivers to the email on your Resend account. Since sign-up requires email verification when a mailer is set, nobody else can finish signing up with a password, and password reset and magic links only work for you. Verify a domain in Resend before inviting testers, have them use Google or Discord, or set `ALLOW_NO_MAILER=true` (and leave the Resend variables out) to skip email entirely.
- **Shared databases share users.** Pointing Preview at your local database is fine for a quick test, but production should have its own (a Neon branch works).
- **Env changes need a new deployment.** Variables apply only to deployments built after the change, so redeploy after adding or editing them.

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
- [Better Auth](https://www.better-auth.com/) + [Drizzle ORM](https://orm.drizzle.team/) on Postgres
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
