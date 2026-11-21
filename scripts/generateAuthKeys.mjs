import { generateKeyPairSync } from "node:crypto";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "jwk" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const jwks = {
  keys: [{ ...publicKey, use: "sig", alg: "RS256", kid: "tesla-auth" }],
};

console.log("JWT_PRIVATE_KEY (copy as a private Convex environment variable):");
console.log(privateKey.trimEnd());
console.log("\nJWKS (copy as a private Convex environment variable):");
console.log(JSON.stringify(jwks));
