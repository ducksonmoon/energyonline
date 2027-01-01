import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

// Named as Liara's panel shows them, under the bucket's "دسترسی با SDK".
const ENDPOINT = process.env.LIARA_ENDPOINT?.replace(/\/$/, "");
const BUCKET = process.env.LIARA_BUCKET_NAME;
const ACCESS_KEY = process.env.LIARA_ACCESS_KEY;
const SECRET_KEY = process.env.LIARA_SECRET_KEY;
// Every bucket has its own address below the endpoint's. The bucket has to be
// public ("عمومی"), otherwise nobody but the key's owner can open what is in it.
const PUBLIC_URL = ENDPOINT && BUCKET && ENDPOINT.replace("://", `://${BUCKET}.`);

export const objectStorageEnabled = Boolean(ENDPOINT && BUCKET && ACCESS_KEY && SECRET_KEY);

let client: S3Client | null = null;
function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      endpoint: ENDPOINT,
      region: "default",
      forcePathStyle: false,
      credentials: { accessKeyId: ACCESS_KEY!, secretAccessKey: SECRET_KEY! },
    });
  }
  return client;
}

// Uploads to the configured bucket and returns the object's public URL. Only
// call this when objectStorageEnabled is true.
export async function uploadObject(key: string, body: Buffer, contentType: string): Promise<string> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: BUCKET!,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return `${PUBLIC_URL}/${key}`;
}

export async function deleteObject(key: string): Promise<void> {
  await getClient().send(new DeleteObjectCommand({ Bucket: BUCKET!, Key: key }));
}

// Recovers the object key from a URL previously returned by uploadObject, so
// it can be deleted later. Returns null for URLs that aren't ours.
export function keyFromPublicUrl(url: string): string | null {
  if (!PUBLIC_URL || !url.startsWith(`${PUBLIC_URL}/`)) return null;
  return url.slice(PUBLIC_URL.length + 1);
}
