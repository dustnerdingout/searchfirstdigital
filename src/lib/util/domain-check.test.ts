import { test } from "node:test";
import assert from "node:assert/strict";
import { friendlyReachError } from "./domain-check";

test("network errors become plain sentences", () => {
  assert.match(friendlyReachError("getaddrinfo EBUSY searchfirstdigtial.com", "searchfirstdigtial.com"), /couldn't find searchfirstdigtial\.com\. Check that the domain is spelled/);
  assert.match(friendlyReachError("getaddrinfo ENOTFOUND x.com", "x.com"), /couldn't find x\.com/);
  assert.match(friendlyReachError("connect ECONNREFUSED 1.2.3.4:443", "x.com"), /refused the connection/);
  assert.match(friendlyReachError("Timed out after 15s", "x.com"), /took too long/);
  assert.match(friendlyReachError("unable to verify the first certificate", "x.com"), /SSL certificate/);
});
