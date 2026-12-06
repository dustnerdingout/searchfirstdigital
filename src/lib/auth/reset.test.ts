import { test } from "node:test";
import assert from "node:assert/strict";
import { createSqliteAdapter } from "@/lib/db/sqlite";
import { useDbForTests } from "@/lib/db/client";
import { authenticate, createUser, passwordStamp } from "@/lib/data/users";
import { completePasswordReset, createPasswordReset, resetTokenValid } from "./reset";

test("password reset: single use, expires, rate limited, rotates sessions", async () => {
  await useDbForTests(await createSqliteAdapter(":memory:"));
  const user = await createUser({ email: "owner@example.com", password: "old password" });
  const stampBefore = await passwordStamp(user.id);

  assert.equal(await createPasswordReset("nobody@example.com"), null, "unknown emails get no token");

  const reset = await createPasswordReset(" OWNER@example.com ");
  assert.ok(reset);
  assert.ok(await resetTokenValid(reset.token));
  assert.equal(await resetTokenValid("made-up-token"), false);

  await assert.rejects(completePasswordReset(reset.token, "short"), /at least 8/);
  const userId = await completePasswordReset(reset.token, "new password 123");
  assert.equal(userId, user.id);
  assert.equal(await authenticate("owner@example.com", "old password"), null);
  assert.equal((await authenticate("owner@example.com", "new password 123"))?.id, user.id);
  assert.notEqual(await passwordStamp(user.id), stampBefore, "old sessions stop matching");

  await assert.rejects(completePasswordReset(reset.token, "another password"), /expired or was already used/);
  assert.equal(await resetTokenValid(reset.token), false);

  // Expiry: a link made two hours ago no longer works.
  const old = await createPasswordReset("owner@example.com", Date.now() - 2 * 60 * 60 * 1000);
  assert.ok(old);
  assert.equal(await resetTokenValid(old.token), false);
  await assert.rejects(completePasswordReset(old.token, "new password 456"), /expired/);

  // Rate limit: one link already this hour, two more allowed, then none.
  assert.ok(await createPasswordReset("owner@example.com"));
  assert.ok(await createPasswordReset("owner@example.com"));
  assert.equal(await createPasswordReset("owner@example.com"), null);
});
