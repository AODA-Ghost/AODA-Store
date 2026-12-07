import fs from "node:fs/promises";
import path from "node:path";
import { SignJWT, jwtVerify } from "jose";

function uploadsRoot() {
  return path.resolve(process.env.UPLOADS_DIR?.trim() || "uploads");
}

function publicRoot() {
  return path.join(uploadsRoot(), "public");
}

function privateRoot() {
  return path.join(uploadsRoot(), "private");
}

function resolveInside(root: string, key: string) {
  const target = path.resolve(root, key);
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("Chave de ficheiro inválida.");
  }
  return target;
}

function proofSecret() {
  const value = process.env.SESSION_SECRET?.trim();
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET tem de ter pelo menos 32 caracteres.");
  }
  return new TextEncoder().encode(value);
}

async function writeFile(root: string, key: string, data: Buffer) {
  const target = resolveInside(root, key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
  return target;
}

/** Guarda uma imagem pública (produtos) em disco e devolve a URL servida pelo próprio site. */
export async function storagePut(key: string, data: Buffer, _contentType?: string) {
  await writeFile(publicRoot(), key, data);
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return { key, url: `/uploads/${encodedKey}` };
}

/** Guarda um comprovativo privado; o acesso passa por um URL assinado temporário. */
export async function storagePutProof(key: string, data: Buffer, _contentType?: string) {
  await writeFile(privateRoot(), key, data);
  return { key };
}

export async function paymentProofSignedUrl(key: string, expiresInSeconds = 3600) {
  const token = await new SignJWT({ key })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${expiresInSeconds}s`)
    .sign(proofSecret());
  return `/api/proofs/${token}`;
}

export async function verifyProofToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, proofSecret(), { algorithms: ["HS256"] });
    return typeof payload.key === "string" ? payload.key : null;
  } catch {
    return null;
  }
}

export function proofFilePath(key: string) {
  return resolveInside(privateRoot(), key);
}

export function publicUploadsDir() {
  return publicRoot();
}

export async function storageDelete(key: string) {
  try {
    await fs.unlink(resolveInside(publicRoot(), key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function deletePaymentProof(key: string) {
  try {
    await fs.unlink(resolveInside(privateRoot(), key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function deleteProductImage(key: string) {
  return storageDelete(key);
}
