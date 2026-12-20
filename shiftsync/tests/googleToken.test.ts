import { test } from "node:test";
import assert from "node:assert/strict";
import { accountFromIdToken } from "../src/auth/googleToken";

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const token = (claims: Record<string, unknown>) =>
  `${encode({ alg: "RS256" })}.${encode(claims)}.signature`;

const validClaims = {
  iss: "https://accounts.google.com",
  aud: "android-client.apps.googleusercontent.com",
  exp: 2_000_000_000,
  email: "Student@Example.com",
  email_verified: true,
  name: "Mia Cruz",
};

test("valid Google ID token returns the account name and email", () => {
  assert.deepEqual(
    accountFromIdToken(
      token(validClaims),
      ["android-client.apps.googleusercontent.com"],
      1_900_000_000,
    ),
    { name: "Mia Cruz", email: "student@example.com" },
  );
});

test("missing name falls back to the email prefix", () => {
  const { name: _name, ...claims } = validClaims;
  assert.deepEqual(
    accountFromIdToken(
      token(claims),
      ["android-client.apps.googleusercontent.com"],
      1_900_000_000,
    ),
    { name: "student", email: "student@example.com" },
  );
});

test("wrong audience, issuer, expiry, or unverified email is rejected", () => {
  const now = 1_900_000_000;
  const audiences = ["android-client.apps.googleusercontent.com"];
  assert.throws(() =>
    accountFromIdToken(token({ ...validClaims, aud: "other" }), audiences, now),
  );
  assert.throws(() =>
    accountFromIdToken(
      token({ ...validClaims, iss: "https://evil.example" }),
      audiences,
      now,
    ),
  );
  assert.throws(() =>
    accountFromIdToken(token({ ...validClaims, exp: now - 1 }), audiences, now),
  );
  assert.throws(() =>
    accountFromIdToken(
      token({ ...validClaims, email_verified: false }),
      audiences,
      now,
    ),
  );
  assert.throws(() => accountFromIdToken("not-a-token", audiences, now));
  assert.throws(() => accountFromIdToken(token(validClaims), [], now));
});
