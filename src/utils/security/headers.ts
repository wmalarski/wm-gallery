const AUTHENTICATED_CACHE_CONTROL = "private, no-store";
const INVITE_CACHE_CONTROL = "no-store";

const STRICT_TRANSPORT_SECURITY = "max-age=31536000; includeSubDomains";
const X_CONTENT_TYPE_OPTIONS = "nosniff";
const X_FRAME_OPTIONS = "DENY";
// `no-referrer` makes browsers send `Origin: null` for same-origin `<form method="post">`
// submissions, which our CSRF guard rejects. `strict-origin` keeps full paths out of
// Referer headers while preserving the real Origin on HTTPS same-origin form posts.
const REFERRER_POLICY = "strict-origin";
const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "autoplay=()",
  "camera=()",
  "display-capture=()",
  "fullscreen=(self)",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  "picture-in-picture=()",
  "publickey-credentials-get=()",
  "screen-wake-lock=()",
  "serial=()",
  "usb=()",
].join(", ");

type HeaderResponse = Pick<Response, "body" | "headers" | "status" | "statusText">;

interface SecurityHeaderOptions {
  /** Request pathname used to choose path-specific cache and referrer policies. */
  pathname: string;
  /** Per-response CSP nonce used by Marko's inline hydration scripts/styles. */
  nonce: string;
  /** Deployment environment; development keeps Vite's inline/HMR assets working. */
  environment: string;
  /** Cloudflare Access team domain allowed as a form redirect target for login. */
  accessTeamDomain?: string;
}

function accessLoginOrigin(accessTeamDomain: string | undefined): string | null {
  const domain = accessTeamDomain?.trim();
  if (!domain) {
    return null;
  }
  try {
    const url = new URL(domain.includes("://") ? domain : `https://${domain}`);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function createCspNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function buildContentSecurityPolicy({
  nonce,
  environment,
  accessTeamDomain,
}: Pick<SecurityHeaderOptions, "nonce" | "environment" | "accessTeamDomain">): string {
  const production = environment === "production";
  const scriptSrc = production
    ? `script-src 'self' 'nonce-${nonce}'`
    : "script-src 'self' 'unsafe-inline'";
  const connectSrc = production ? "connect-src 'self'" : "connect-src 'self' ws: wss:";
  const accessOrigin = accessLoginOrigin(accessTeamDomain);
  const formAction = accessOrigin ? `'self' ${accessOrigin}` : "'self'";

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    `form-action ${formAction}`,
    "script-src-attr 'none'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    connectSrc,
  ].join("; ");
}

function isInvitePath(pathname: string): boolean {
  return pathname === "/invite" || pathname.startsWith("/invite/");
}

function setResponseHeaders(headers: Headers, options: SecurityHeaderOptions): void {
  headers.set("content-security-policy", buildContentSecurityPolicy(options));
  headers.set("strict-transport-security", STRICT_TRANSPORT_SECURITY);
  headers.set("x-content-type-options", X_CONTENT_TYPE_OPTIONS);
  headers.set("x-frame-options", X_FRAME_OPTIONS);
  headers.set("referrer-policy", REFERRER_POLICY);
  headers.set("permissions-policy", PERMISSIONS_POLICY);

  const contentType = headers.get("content-type")?.toLowerCase() ?? "";
  if (isInvitePath(options.pathname)) {
    // Invite tokens live in the URL path; never let them be cached.
    headers.set("cache-control", INVITE_CACHE_CONTROL);
  } else if (contentType.includes("text/html") || !headers.has("cache-control")) {
    // Authenticated HTML, admin pages, and dynamic API/error responses default
    // to private/no-store. Media responses set their own shorter private
    // immutable policy and are preserved.
    headers.set("cache-control", AUTHENTICATED_CACHE_CONTROL);
  }
}

/**
 * Applies baseline security headers plus cache and referrer policies to every
 * Worker response, including error pages returned directly from middleware.
 */
export function applySecurityHeaders<T extends HeaderResponse>(
  response: T,
  options: SecurityHeaderOptions,
): T | Response {
  try {
    setResponseHeaders(response.headers, options);
    return response;
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  // Responses from fetch()/Response.redirect() can have immutable headers.
  const copy = new Response(response.body, response);
  setResponseHeaders(copy.headers, options);
  return copy;
}
