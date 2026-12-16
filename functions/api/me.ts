import type { ApiData } from "./_middleware.ts";
import type { Env } from "./_shared/types.ts";

export const onRequestGet: PagesFunction<Env, string, ApiData> = async ({
  data,
}) => {
  return Response.json({
    email: data.identity.email,
    sub: data.identity.sub ?? null,
  });
};
