import { AwsClient } from "aws4fetch";

import { env } from "@/server/env";

/** Cloudflare R2 through its S3 API. The bucket stays private: clients get presigned URLs. */
const r2 = new AwsClient({
  accessKeyId: env.R2_ACCESS_KEY_ID,
  region: "auto",
  secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  service: "s3",
});

const UPLOAD_URL_TTL_SECONDS = 60 * 60;
const DOWNLOAD_URL_TTL_SECONDS = 6 * 60 * 60;

const objectUrl = (key: string) =>
  new URL(`${env.R2_ENDPOINT}/${env.R2_BUCKET}/${key}`);

const presign = async (key: string, method: "GET" | "PUT", ttl: number) => {
  const url = objectUrl(key);
  url.searchParams.set("X-Amz-Expires", String(ttl));
  const signed = await r2.sign(url, { aws: { signQuery: true }, method });
  return signed.url;
};

/** A URL the desktop app PUTs the object's bytes to, valid for an hour. */
export const presignUpload = async (key: string) =>
  await presign(key, "PUT", UPLOAD_URL_TTL_SECONDS);

/** A URL to play or download the object, valid for six hours. */
export const presignDownload = async (key: string) =>
  await presign(key, "GET", DOWNLOAD_URL_TTL_SECONDS);

export const objectExists = async (key: string) => {
  const response = await r2.fetch(objectUrl(key), { method: "HEAD" });
  return response.ok;
};

export const readObject = async (key: string) => {
  const response = await r2.fetch(objectUrl(key));
  if (!response.ok) {
    throw new Error(`R2 returned ${response.status} for ${key}.`);
  }
  return new Uint8Array(await response.arrayBuffer());
};

export const writeObject = async (
  key: string,
  data: Uint8Array,
  contentType: string
) => {
  const response = await r2.fetch(objectUrl(key), {
    // A copy, so its buffer is a plain ArrayBuffer that fetch accepts.
    body: new Uint8Array(data),
    headers: { "Content-Type": contentType },
    method: "PUT",
  });
  if (!response.ok) {
    throw new Error(`R2 returned ${response.status} for ${key}.`);
  }
};
