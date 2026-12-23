import { randomInt } from "node:crypto";

export const CERTIFICATE_STATUSES = ["issued", "revoked"];
export const ISSUER_NAME = "GBeyond Skills";

// 32 characters without 0, 1, I and O, so an ID can be read aloud or typed without mistakes.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Format: GBS-XXXX-XXXX-XXXX-XXXX (16 random characters = 80 bits).
// randomInt uses the operating system's cryptographic random generator, so IDs cannot be guessed,
// and they say nothing about the student, the course or how many certificates exist.
export const CERTIFICATE_ID_PATTERN = /^GBS(?:-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}){4}$/;

export function generateCertificateId() {
  const groups = [];
  for (let group = 0; group < 4; group += 1) {
    let part = "";
    for (let index = 0; index < 4; index += 1) part += ALPHABET[randomInt(ALPHABET.length)];
    groups.push(part);
  }
  return `GBS-${groups.join("-")}`;
}

// Accepts what a person may type or paste (lower case, spaces around it) and returns the canonical
// ID, or null if it is not a well-formed certificate ID.
export function normalizeCertificateId(value) {
  if (typeof value !== "string" || value.length > 40) return null;
  const id = value.trim().toUpperCase();
  return CERTIFICATE_ID_PATTERN.test(id) ? id : null;
}

export const REVOKE_REASON_MIN = 5;
export const REVOKE_REASON_MAX = 500;