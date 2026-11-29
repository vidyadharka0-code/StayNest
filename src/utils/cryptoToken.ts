import crypto from "crypto";

/**
 * Generates a high-entropy cryptographically secure random token (64 hex characters)
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Computes the deterministic SHA-256 hash of a token for secure database storage and lookup
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token.trim()).digest("hex");
}
