import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Encryption for stored API keys (AES-256-GCM).
 *
 * The key comes from CONTINUUM_SECRET. In local single-user mode, if it's not
 * set, a random secret is generated once into .data/secret (outside git).
 * Production deployments must set CONTINUUM_SECRET explicitly.
 */
function secretKey(): Buffer {
  let secret = process.env.CONTINUUM_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production" && process.env.DATABASE_URL) {
      throw new Error("CONTINUUM_SECRET must be set in production to store API keys.");
    }
    const file = path.join(process.cwd(), ".data", "secret");
    if (fs.existsSync(file)) secret = fs.readFileSync(file, "utf8").trim();
    else {
      secret = crypto.randomBytes(32).toString("base64");
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, secret, { mode: 0o600 });
    }
  }
  return crypto.createHash("sha256").update(secret).digest();
}

export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", secretKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64"), tag.toString("base64"), enc.toString("base64")].join(":");
}

export function decrypt(blob: string): string {
  const [v, iv, tag, data] = blob.split(":");
  if (v !== "v1") throw new Error("Unknown key format");
  const decipher = crypto.createDecipheriv("aes-256-gcm", secretKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

export function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}
