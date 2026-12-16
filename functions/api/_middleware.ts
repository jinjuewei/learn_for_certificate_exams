import { verifyAccessJwt, isDevBypass } from "./_shared/jwt.ts";
import type { AccessIdentity, Env } from "./_shared/types.ts";

export type ApiData = {
  identity: AccessIdentity;
};

function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get("Origin") || "";
  // Same-origin app; allow the Pages host when present.
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers":
      "Content-Type, Cf-Access-Jwt-Assertion, Authorization",
    "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
  };
}

export const onRequest: PagesFunction<Env, string, ApiData> = async (context) => {
  const { request, next, data, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(request) });
  }

  // /api/login is public so Access can intercept the navigation.
  const url = new URL(request.url);
  if (url.pathname === "/api/login" || url.pathname === "/api/login/") {
    return next();
  }

  try {
    const identity = await verifyAccessJwt(request, env);
    data.identity = identity;
    const response = await next();
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(corsHeaders(request))) {
      headers.set(k, v);
    }
    if (isDevBypass(env)) {
      headers.set("X-LFCE-Auth", "dev-bypass");
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unauthorized";
    return new Response(JSON.stringify({ error: message }), {
      status: 401,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders(request),
      },
    });
  }
};
