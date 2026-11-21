export function hashCode(code: string) {
  return crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(code.trim()))
    .then((digest) =>
      Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
      ).join("")
    );
}
