import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';

const endpoint = process.env.STORAGE_ENDPOINT;
const bucket = process.env.STORAGE_BUCKET;
const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;

if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
  throw new Error('Storage configuration is incomplete; check STORAGE_* values in .env.');
}

const client = new S3Client({
  endpoint,
  region: process.env.STORAGE_REGION ?? 'auto',
  forcePathStyle: true,
  credentials: { accessKeyId, secretAccessKey },
});

try {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch (error) {
    if (!(error instanceof S3ServiceException) || error.$metadata.httpStatusCode !== 404) {
      throw error;
    }

    await client.send(new CreateBucketCommand({ Bucket: bucket }));
    console.log(`Created development bucket "${bucket}".`);
  }
} finally {
  client.destroy();
}
