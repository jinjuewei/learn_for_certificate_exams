import assert from "node:assert/strict";
import test from "node:test";
import {
  verifyAccessJwt,
  isDevBypass,
} from "../functions/api/_shared/jwt.ts";

test("dev bypass returns DEV_USER_EMAIL when flag is set", async () => {
  const identity = await verifyAccessJwt(new Request("https://example.com/api/me"), {
    DEV_AUTH_BYPASS: "1",
    DEV_USER_EMAIL: "Dev@Example.com",
  });
  assert.equal(identity.email, "dev@example.com");
  assert.equal(
    isDevBypass({ DEV_AUTH_BYPASS: "1", DEV_USER_EMAIL: "a@b.c" }),
    true,
  );
});

test("dev bypass is off unless flag is exactly 1", async () => {
  assert.equal(isDevBypass({ DEV_AUTH_BYPASS: "true", DEV_USER_EMAIL: "a@b.c" }), false);
  await assert.rejects(
    () =>
      verifyAccessJwt(new Request("https://example.com/api/me"), {
        DEV_AUTH_BYPASS: "0",
        DEV_USER_EMAIL: "a@b.c",
        ACCESS_TEAM_DOMAIN: "https://example.cloudflareaccess.com",
        ACCESS_AUD: "aud",
      }),
    /Missing Access JWT/,
  );
});
