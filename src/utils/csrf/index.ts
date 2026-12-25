const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS", "TRACE"]);

type CrossOriginCheckReason =
  | "invalid_request_url"
  | "sec_fetch_site"
  | "invalid_origin"
  | "origin_mismatch"
  | "invalid_referer"
  | "referer_mismatch";

type CrossOriginCheckResult = { ok: true } | { ok: false; reason: CrossOriginCheckReason };

interface CrossOriginCheckOptions {
  /** The public request URL; defaults to `request.url`. */
  url?: URL | string;
}

function normalizeOrigin(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "null" || trimmed.includes(",")) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Returns whether a request method can change server or browser state and
 * therefore needs cross-origin (CSRF) protection.
 */
export function isUnsafeHttpMethod(method: string): boolean {
  return !SAFE_HTTP_METHODS.has(method.toUpperCase());
}

/**
 * Checks cross-origin protections for state-changing requests using Fetch
 * Metadata (`Sec-Fetch-Site`) and the `Origin`/`Referer` headers.
 *
 * The check fails closed when a browser-provided header is present but invalid
 * or points at another origin. Requests carrying none of these headers (for
 * example server-to-server or CLI clients) are allowed because they do not
 * carry a victim browser's ambient credentials.
 */
export function checkCrossOriginRequest(
  request: Request,
  options: CrossOriginCheckOptions = {},
): CrossOriginCheckResult {
  if (!isUnsafeHttpMethod(request.method)) {
    return { ok: true };
  }

  let requestUrl: URL;
  try {
    requestUrl = new URL(options.url === undefined ? request.url : options.url.toString());
  } catch {
    return { ok: false, reason: "invalid_request_url" };
  }
  const expectedOrigin = requestUrl.origin;

  // Reject cross-site and even same-site (for example sibling subdomain)
  // state-changing requests; only the serving origin is trusted.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite !== null) {
    if (fetchSite.trim().toLowerCase() !== "same-origin") {
      return { ok: false, reason: "sec_fetch_site" };
    }
  }

  const origin = request.headers.get("origin");
  if (origin !== null) {
    const normalizedOrigin = normalizeOrigin(origin);
    if (normalizedOrigin === null) {
      return { ok: false, reason: "invalid_origin" };
    }
    if (normalizedOrigin !== expectedOrigin) {
      return { ok: false, reason: "origin_mismatch" };
    }
    return { ok: true };
  }

  const referer = request.headers.get("referer");
  if (referer !== null) {
    const normalizedReferer = normalizeOrigin(referer);
    if (normalizedReferer === null) {
      return { ok: false, reason: "invalid_referer" };
    }
    if (normalizedReferer !== expectedOrigin) {
      return { ok: false, reason: "referer_mismatch" };
    }
  }

  return { ok: true };
}
