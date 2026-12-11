import { getIP } from "@better-auth/core/utils/ip";
import { betterAuth, type GenericEndpointContext } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, magicLink } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { baseURL, env, isBuildPhase, trustedOrigins } from "@/lib/env";
import { requireDeletionPassword } from "./delete-account";
import {
	captureMissingProviderAvatarAfterUpdate,
	captureProviderAvatarAfterLink,
	forgetProviderAvatarAfterUnlink,
} from "./link-hooks";
import {
	canSendMail,
	hasRealMailer,
	renderActionEmail,
	sendMail,
} from "./mailer";
import {
	clearPendingEmailChange,
	EMAIL_LINK_EXPIRES_IN,
	recordPendingEmailChange,
	requirePendingEmailChange,
} from "./pending-email";
import { enabledProviderConfigs } from "./providers";
import {
	consumeRateLimit,
	EMAIL_RATE_LIMIT,
	emailRateLimitKey,
	MAIL_SENDING_PATHS,
	SIGN_IN_ADDRESS_RATE_LIMIT,
	SIGN_IN_CLIENT_RATE_LIMIT,
	signInRateLimitKeys,
} from "./rate-limit";
import { ADMIN_ROLES, DEFAULT_ROLE, type Role } from "./roles";

// Admin plugin permissions per role. Adding a role to ROLES in roles.ts makes
// this a type error until it gets permissions here (setRole rejects unknown roles).
const accessControl = createAccessControl(defaultStatements);
// Admins can view users, ban or unban them and revoke their sessions. Not
// granted: impersonation, changing roles (use `bun run seed:admin`), deleting
// users and setting their password, email or phone.
const adminAc = accessControl.newRole({
	user: ["list", "get", "ban"],
	session: ["list", "revoke"],
});
const rolePermissions = {
	user: userAc,
	admin: adminAc,
} satisfies Record<Role, unknown>;

// Magic links and password reset need a mailer that reaches the user. In
// development the console mailer prints the link; production needs a real one.
export const magicLinkEnabled = canSendMail;
export const passwordResetEnabled = canSendMail;
// a verified address only changes once the new one is confirmed by email
export const changeEmailEnabled = canSendMail;

// Better Auth's rate limiting is on in production only; follow it
const rateLimitEnabled = env.NODE_ENV === "production";

const SIGN_IN_PATH = "/sign-in/email";

// Browser-facing endpoints that return or refresh a user's provider tokens.
// Nothing in the app calls them from the browser; server code still uses
// `auth.api.getAccessToken`, which these paths don't affect.
const DISABLED_TOKEN_PATHS = [
	"/get-access-token",
	"/refresh-token",
	"/account-info",
];

// Better Auth only checks `sendResetPassword` when a reset is requested; the
// endpoints that consume a token would still accept one issued earlier.
const RESET_PASSWORD_PATHS = ["/reset-password", "/reset-password/:token"];

const assertPasswordResetEnabled = (path: string) => {
	if (passwordResetEnabled || !RESET_PASSWORD_PATHS.includes(path)) return;
	throw new APIError("BAD_REQUEST", {
		message: "Password reset is disabled.",
		code: "RESET_PASSWORD_DISABLED",
	});
};

// counts one email to `email` and returns whether it is within the quota
const consumeEmailQuota = async (email: string) =>
	!rateLimitEnabled ||
	consumeRateLimit(emailRateLimitKey(email), EMAIL_RATE_LIMIT);

// caps mail per address across the mail-sending endpoints (see rate-limit.ts)
const limitMailPerAddress = async (path: string, email: unknown) => {
	if (!MAIL_SENDING_PATHS.includes(path)) return;
	if (typeof email !== "string" || !email) return;

	if (await consumeEmailQuota(email)) return;
	throw new APIError("TOO_MANY_REQUESTS", {
		message:
			"Too many emails were requested for this address. Try again later.",
	});
};

// password attempts, per address and IP and per address (see rate-limit.ts)
const throttleSignIn = async (ctx: GenericEndpointContext) => {
	const email = ctx.body?.email;
	if (!rateLimitEnabled || ctx.path !== SIGN_IN_PATH) return;
	if (typeof email !== "string" || !email) return;

	const ip = getIP(
		ctx.request ?? ctx.headers ?? new Headers(),
		ctx.context.options,
	);
	const keys = signInRateLimitKeys(email, ip ?? "");
	// without a resolvable IP every client would share the tight per-IP bucket,
	// so only the per-address cap applies
	const [clientAllowed, addressAllowed] = await Promise.all([
		!ip || consumeRateLimit(keys.client, SIGN_IN_CLIENT_RATE_LIMIT),
		consumeRateLimit(keys.address, SIGN_IN_ADDRESS_RATE_LIMIT),
	]);
	if (clientAllowed && addressAllowed) return;
	throw new APIError("TOO_MANY_REQUESTS", {
		message: "Too many sign-in attempts. Try again later.",
	});
};

const beforeAuthRequest = createAuthMiddleware(async (ctx) => {
	await requireDeletionPassword(ctx);
	assertPasswordResetEnabled(ctx.path);
	await throttleSignIn(ctx);
	// `/change-email` mails the new address
	await limitMailPerAddress(ctx.path, ctx.body?.email ?? ctx.body?.newEmail);
	await requirePendingEmailChange(ctx);
});

const afterAuthRequest = createAuthMiddleware(async (ctx) => {
	await recordPendingEmailChange(ctx, ctx.context.returned);
});

const socialProviders = Object.fromEntries(
	enabledProviderConfigs.map(({ id, clientId, clientSecret }) => [
		id,
		{ clientId, clientSecret },
	]),
);

const magicLinkPlugins = magicLinkEnabled
	? [
			magicLink({
				expiresIn: 60 * 10,
				// a leaked verification table can't be used to sign in
				storeToken: "hashed",
				sendMagicLink: async ({ email, url }) => {
					await sendMail({
						to: email,
						subject: "Your sign-in link",
						html: renderActionEmail({
							heading: "Sign in",
							body: "Use the button below to sign in. The link expires in 10 minutes and works once.",
							actionLabel: "Sign in",
							actionUrl: url,
						}),
					});
				},
			}),
		]
	: [];

type AuthEmail = { user: { email: string }; url: string };

const sendResetPassword = async ({ user, url }: AuthEmail) => {
	await sendMail({
		to: user.email,
		subject: "Reset your password",
		html: renderActionEmail({
			heading: "Reset your password",
			body: "Use the button below to choose a new password. The link expires in 1 hour.",
			actionLabel: "Reset password",
			actionUrl: url,
		}),
	});
};

const isRequestTo = (path: string, request?: Request) =>
	Boolean(request && new URL(request.url).pathname.endsWith(path));

const sendVerificationEmail = async (
	{ user, url }: AuthEmail,
	request?: Request,
) => {
	// Sign-in resends verification to unverified accounts, outside the mail-quota
	// hook. Over the quota the email is skipped; sign-in still answers normally.
	if (
		isRequestTo(SIGN_IN_PATH, request) &&
		!(await consumeEmailQuota(user.email))
	) {
		return;
	}
	// sent to the new address; the email changes once the link is opened
	if (isRequestTo("/change-email", request)) {
		await sendMail({
			to: user.email,
			subject: "Confirm your new email",
			html: renderActionEmail({
				heading: "Confirm your new email",
				body: "Use the button below to make this your account's email address. If you didn't ask for this, ignore this email.",
				actionLabel: "Confirm email",
				actionUrl: url,
			}),
		});
		return;
	}
	await sendMail({
		to: user.email,
		subject: "Verify your email",
		html: renderActionEmail({
			heading: "Verify your email",
			body: "Confirm your email address to finish setting up your account.",
			actionLabel: "Verify email",
			actionUrl: url,
		}),
	});
};

export const auth = betterAuth({
	baseURL,
	// `next build` evaluates this module without runtime secrets; env.ts
	// enforces a real secret everywhere else
	secret:
		env.BETTER_AUTH_SECRET ??
		(isBuildPhase
			? "build-phase-placeholder-secret-not-used-at-runtime"
			: undefined),
	trustedOrigins,
	database: drizzleAdapter(db, { provider: "pg", schema }),
	emailAndPassword: {
		enabled: true,
		requireEmailVerification: hasRealMailer,
		revokeSessionsOnPasswordReset: true,
		// without it Better Auth refuses reset requests
		sendResetPassword: passwordResetEnabled ? sendResetPassword : undefined,
	},
	emailVerification: {
		sendOnSignUp: hasRealMailer,
		sendOnSignIn: hasRealMailer,
		autoSignInAfterVerification: true,
		expiresIn: EMAIL_LINK_EXPIRES_IN,
		sendVerificationEmail: canSendMail ? sendVerificationEmail : undefined,
	},
	session: {
		// Session reads trust a signed cookie for 5 minutes instead of querying
		// the database. Revoked sessions, bans and role changes can take that
		// long to apply to requireSession(); Better Auth's sensitive endpoints
		// (password, unlink, revoke, delete) always re-read the database.
		// Server components can't renew the cookie, only sign-in, server actions
		// and /api/auth requests do.
		cookieCache: { enabled: true, maxAge: 5 * 60 },
	},
	user: {
		deleteUser: { enabled: true },
		changeEmail: {
			enabled: changeEmailEnabled,
			// an unverified address has nothing to protect: switch now and send
			// verification to the new one (otherwise it would stay unverified)
			updateEmailWithoutVerification: true,
		},
	},
	socialProviders,
	disabledPaths: DISABLED_TOKEN_PATHS,
	account: {
		// access and refresh tokens are encrypted with BETTER_AUTH_SECRET at rest
		encryptOAuthTokens: true,
		accountLinking: {
			enabled: true,
			// Implicit linking needs a verified provider email AND a verified local
			// email (Better Auth's requireLocalEmailVerified default). Linking onto
			// an unverified local account would let whoever registered the address
			// first share the account; those users get `account_not_linked`.
			trustedProviders: [],
			// a signed-in user may link a provider account that uses another email
			allowDifferentEmails: true,
		},
	},
	databaseHooks: {
		user: {
			update: { after: clearPendingEmailChange },
		},
		account: {
			create: {
				after: captureProviderAvatarAfterLink,
			},
			update: { after: captureMissingProviderAvatarAfterUpdate },
			delete: { after: forgetProviderAvatarAfterUnlink },
		},
	},
	hooks: { before: beforeAuthRequest, after: afterAuthRequest },
	advanced: {
		// session lookups read the session and its user in one query, not two
		database: { joins: true },
	},
	rateLimit: {
		storage: "database",
		customRules: {
			"/sign-in/magic-link": { window: 60, max: 3 },
			"/request-password-reset": { window: 60, max: 3 },
			"/change-email": { window: 60, max: 3 },
		},
	},
	plugins: [
		admin({
			ac: accessControl,
			roles: rolePermissions,
			defaultRole: DEFAULT_ROLE,
			adminRoles: ADMIN_ROLES,
		}),
		...magicLinkPlugins,
		// must stay last: lets server actions set auth cookies
		nextCookies(),
	],
});

export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];
