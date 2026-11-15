import { paymentProofBucket, storageBucket, supabaseAdmin } from "./supabase";

export async function storagePutTo(bucket: string, key: string, data: Buffer, contentType: string, isPublic = false) {
  if (!supabaseAdmin) throw new Error("Supabase Storage não está configurado. Defina SUPABASE_SERVICE_ROLE_KEY no servidor.");
  const { error } = await supabaseAdmin.storage.from(bucket).upload(key, data, { contentType, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error(`Upload falhou: ${error.message}`);
  const publicUrl = isPublic ? supabaseAdmin.storage.from(bucket).getPublicUrl(key).data.publicUrl : null;
  return { key, url: publicUrl ?? `/${key}` };
}

export async function storagePut(key: string, data: Buffer, contentType: string) {
  return storagePutTo(storageBucket, key, data, contentType, true);
}

export async function storagePutProof(key: string, data: Buffer, contentType: string) {
  return storagePutTo(paymentProofBucket, key, data, contentType, false);
}

export async function storageSignedUrl(bucket: string, key: string, expiresInSeconds = 3600): Promise<string | null> {
  if (!supabaseAdmin) throw new Error("Supabase Storage não está configurado. Defina SUPABASE_SERVICE_ROLE_KEY no servidor.");
  const { data, error } = await supabaseAdmin.storage.from(bucket).createSignedUrl(key, expiresInSeconds);
  if (error) throw new Error(`Não foi possível gerar o link: ${error.message}`);
  return data?.signedUrl ?? null;
}

export async function storageDelete(bucket: string, key: string) {
  if (!supabaseAdmin) throw new Error("Supabase Storage não está configurado. Defina SUPABASE_SERVICE_ROLE_KEY no servidor.");
  const { error } = await supabaseAdmin.storage.from(bucket).remove([key]);
  if (error) throw new Error(`Remoção falhou: ${error.message}`);
}

export async function paymentProofSignedUrl(key: string, expiresInSeconds = 3600) {
  return storageSignedUrl(paymentProofBucket, key, expiresInSeconds);
}

export async function deletePaymentProof(key: string) {
  return storageDelete(paymentProofBucket, key);
}

export async function deleteProductImage(key: string) {
  return storageDelete(storageBucket, key);
}