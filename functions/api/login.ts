import type { Env } from "./_shared/types.ts";

/**
 * Public endpoint. When Cloudflare Access protects /api/*, navigating here
 * triggers the PIN login. After success, redirect to the `return` query param
 * (same-origin path only).
 */
export const onRequestGet: PagesFunction<Env> = async ({ request }) => {
  const url = new URL(request.url);
  const ret = url.searchParams.get("return") || "/";
  // Prevent open redirects — only relative same-origin paths.
  const safe =
    ret.startsWith("/") && !ret.startsWith("//") ? ret : "/";
  return Response.redirect(new URL(safe, url.origin).toString(), 302);
};
