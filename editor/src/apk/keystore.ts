import { openDB } from "idb";
import forge from "node-forge";

const DB_NAME = "wfpush-keystore";
const STORE = "keys";
const KEY_ID = "signing-keypair";

export interface StoredKeyPair {
  privatePem: string;
  certPem: string;
  /** Combined PEM expected by pack-wasm: cert block + private key block */
  combinedPem: string;
}

async function openKeyDb() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      db.createObjectStore(STORE);
    },
  });
}

async function generateAndStore(): Promise<StoredKeyPair> {
  const keypair = forge.pki.rsa.generateKeyPair(2048);

  const cert = forge.pki.createCertificate();
  cert.publicKey = keypair.publicKey;
  cert.serialNumber = randomHex(8);
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date(Date.now() + 1000 * 60 * 60 * 24 * 365 * 25);
  const attrs = [{ name: "commonName", value: "wfpush" }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keypair.privateKey, forge.md.sha256.create());

  const privateKeyInfo = forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(keypair.privateKey));
  const privatePem = forge.pki.privateKeyInfoToPem(privateKeyInfo);
  const certPem = forge.pki.certificateToPem(cert);
  const combinedPem = `${certPem}\n${privatePem}`;

  const stored: StoredKeyPair = { privatePem, certPem, combinedPem };
  const db = await openKeyDb();
  await db.put(STORE, stored, KEY_ID);
  return stored;
}

export async function loadOrCreateKeypair(): Promise<StoredKeyPair> {
  const db = await openKeyDb();
  const existing = (await db.get(STORE, KEY_ID)) as StoredKeyPair | undefined;
  if (existing) return existing;
  return generateAndStore();
}

export async function rotateKeypair(): Promise<StoredKeyPair> {
  const db = await openKeyDb();
  await db.delete(STORE, KEY_ID);
  return generateAndStore();
}

export function exportAsPemBlob(stored: StoredKeyPair): Blob {
  return new Blob([stored.combinedPem], { type: "application/x-pem-file" });
}

function randomHex(bytes: number): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
