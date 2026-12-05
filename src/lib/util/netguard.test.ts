import { test } from "node:test";
import assert from "node:assert/strict";
import { assertPublicUrl, isPrivateAddress } from "./netguard";

test("private, loopback and metadata addresses are blocked", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "::1", "fd00::1", "::ffff:10.0.0.1", "0.0.0.0"]) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1111"]) assert.equal(isPrivateAddress(ip), false, ip);
  await assert.rejects(assertPublicUrl("http://169.254.169.254/latest/meta-data/"), /private/);
  await assert.rejects(assertPublicUrl("http://localhost:3000/"), /port|private/);
  await assert.rejects(assertPublicUrl("file:///etc/passwd"), /http/);
});
