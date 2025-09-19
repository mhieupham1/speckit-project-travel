import { Client as MinioClient } from 'minio';
import { logger } from './logger';

// MinIO configuration
const minioConfig = {
  endPoint: process.env.MINIO_ENDPOINT?.split(':')[0] || 'localhost',
  port: parseInt(process.env.MINIO_ENDPOINT?.split(':')[1] || '9000'),
  useSSL: process.env.NODE_ENV === 'production',
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
};

// Create MinIO client
export const minioClient = new MinioClient(minioConfig);

// Bucket configuration
export const TOUR_MEDIA_BUCKET = process.env.MINIO_BUCKET_NAME || 'tour-media';

/**
 * Initialize MinIO bucket if it doesn't exist
 */
export async function initializeBucket(): Promise<void> {
  try {
    const bucketExists = await minioClient.bucketExists(TOUR_MEDIA_BUCKET);

    if (!bucketExists) {
      await minioClient.makeBucket(TOUR_MEDIA_BUCKET, 'us-east-1');
      logger.info(`Created MinIO bucket: ${TOUR_MEDIA_BUCKET}`);

      // Set bucket policy to allow public read access to images
      const bucketPolicy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${TOUR_MEDIA_BUCKET}/*`],
          },
        ],
      };

      await minioClient.setBucketPolicy(
        TOUR_MEDIA_BUCKET,
        JSON.stringify(bucketPolicy)
      );

      logger.info(`Set public read policy for bucket: ${TOUR_MEDIA_BUCKET}`);
    } else {
      logger.info(`MinIO bucket already exists: ${TOUR_MEDIA_BUCKET}`);
    }
  } catch (error) {
    logger.error('Failed to initialize MinIO bucket:', error);
    throw error;
  }
}

/**
 * Generate a unique filename for uploaded images
 */
export function generateImageFilename(originalName: string): string {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 15);
  const extension = originalName.split('.').pop()?.toLowerCase() || 'jpg';

  return `tours/${timestamp}-${randomString}.${extension}`;
}

/**
 * Upload image to MinIO
 */
export async function uploadImage(
  imageBuffer: Buffer,
  filename: string,
  contentType: string
): Promise<string> {
  try {
    const objectName = generateImageFilename(filename);

    await minioClient.putObject(
      TOUR_MEDIA_BUCKET,
      objectName,
      imageBuffer,
      imageBuffer.length,
      {
        'Content-Type': contentType,
        'Cache-Control': 'max-age=31536000', // 1 year cache
      }
    );

    const imageUrl = await getImageUrl(objectName);

    logger.info(`Image uploaded successfully: ${objectName}`);
    return imageUrl;
  } catch (error) {
    logger.error('Failed to upload image to MinIO:', error);
    throw error;
  }
}

/**
 * Get public URL for an image
 */
export async function getImageUrl(objectName: string): Promise<string> {
  try {
    // For development, generate presigned URL that doesn't expire
    // In production, you might want to use a CDN URL
    const protocol = minioConfig.useSSL ? 'https' : 'http';
    const port = minioConfig.port === 443 || minioConfig.port === 80 ? '' : `:${minioConfig.port}`;

    return `${protocol}://${minioConfig.endPoint}${port}/${TOUR_MEDIA_BUCKET}/${objectName}`;
  } catch (error) {
    logger.error('Failed to generate image URL:', error);
    throw error;
  }
}

/**
 * Delete image from MinIO
 */
export async function deleteImage(objectName: string): Promise<void> {
  try {
    await minioClient.removeObject(TOUR_MEDIA_BUCKET, objectName);
    logger.info(`Image deleted successfully: ${objectName}`);
  } catch (error) {
    logger.error('Failed to delete image from MinIO:', error);
    throw error;
  }
}

/**
 * Get image metadata
 */
export async function getImageMetadata(objectName: string) {
  try {
    const stat = await minioClient.statObject(TOUR_MEDIA_BUCKET, objectName);
    return stat;
  } catch (error) {
    logger.error('Failed to get image metadata:', error);
    throw error;
  }
}

/**
 * List all images in bucket with optional prefix
 */
export async function listImages(prefix = 'tours/'): Promise<string[]> {
  try {
    const objects: string[] = [];
    const stream = minioClient.listObjects(TOUR_MEDIA_BUCKET, prefix, true);

    return new Promise((resolve, reject) => {
      stream.on('data', (obj) => {
        if (obj.name) {
          objects.push(obj.name);
        }
      });

      stream.on('end', () => {
        resolve(objects);
      });

      stream.on('error', (err) => {
        reject(err);
      });
    });
  } catch (error) {
    logger.error('Failed to list images:', error);
    throw error;
  }
}

/**
 * Health check for MinIO connection
 */
export async function checkMinioHealth(): Promise<boolean> {
  try {
    await minioClient.bucketExists(TOUR_MEDIA_BUCKET);
    return true;
  } catch (error) {
    logger.error('MinIO health check failed:', error);
    return false;
  }
}