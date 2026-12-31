import {
  createHmac,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
export const lifetime = 60 * 60 * 24 * 90;
function mac(secret, value) {
  return createHmac("sha256", secret).update(value).digest();
}
export function matches(key, secret) {
  return Boolean(
    secret &&
    typeof key === "string" &&
    timingSafeEqual(
      mac(secret, "login:" + key),
      mac(secret, "login:" + secret),
    ),
  );
}
export function issue(secret, now = Date.now()) {
  const exp = now + lifetime * 1000;
  return exp + "." + mac(secret, "session:" + exp).toString("hex");
}
export function valid(token, secret, now = Date.now()) {
  if (!secret || !token || !/^\d{13}\.[0-9a-f]{64}$/.test(token)) return false;
  const [exp, sig] = token.split(".");
  return (
    Number(exp) > now &&
    timingSafeEqual(Buffer.from(sig, "hex"), mac(secret, "session:" + exp))
  );
}
export function seal(item, secret, slug) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", mac(secret, "data:" + slug), iv);
  return Buffer.concat([
    iv,
    cipher.update(JSON.stringify(item)),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64url");
}
export function unseal(value, secret, slug) {
  if (!value) return null;
  try {
    const data = Buffer.from(value, "base64url"),
      cipher = createDecipheriv(
        "aes-256-gcm",
        mac(secret, "data:" + slug),
        data.subarray(0, 12),
      );
    cipher.setAuthTag(data.subarray(-16));
    return JSON.parse(
      Buffer.concat([
        cipher.update(data.subarray(12, -16)),
        cipher.final(),
      ]).toString(),
    );
  } catch {
    return null;
  }
}
