import { createReadStream } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { DeleteObjectCommand, GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export interface StorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export interface Storage {
  putFile(key: string, localPath: string, contentType: string): Promise<void>;
  signedDownloadUrl(key: string, filename: string, ttlSeconds: number): Promise<string>;
  deleteObject(key: string): Promise<void>;
}

/** Random, unguessable object key (docs/05, SEC-042: at least 128 bits). */
export function randomObjectKey(): string {
  return `media/${randomBytes(24).toString('base64url')}`;
}

/** Keeps Content-Disposition safe: no quotes, separators, or control characters. */
export function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '').slice(0, 120);
  return cleaned || 'download';
}

export function createStorage(cfg: StorageConfig): Storage {
  const client = new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    forcePathStyle: true,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  });

  return {
    async putFile(key, localPath, contentType) {
      const upload = new Upload({
        client,
        params: {
          Bucket: cfg.bucket,
          Key: key,
          Body: createReadStream(localPath),
          ContentType: contentType,
        },
        queueSize: 3,
        partSize: 8 * 1024 * 1024,
      });
      await upload.done();
    },

    async signedDownloadUrl(key, filename, ttlSeconds) {
      const command = new GetObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${sanitizeFilename(filename)}"`,
      });
      return getSignedUrl(client, command, { expiresIn: ttlSeconds });
    },

    async deleteObject(key) {
      await client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
    },
  };
}
