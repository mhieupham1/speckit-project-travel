import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';
import { uploadImage, generateThumbnail } from '@/lib/image-processing';
import { minioClient } from '@/lib/minio';
import { z } from 'zod';
import { AuditLogger } from '@/lib/audit';
import { rateLimitAdmin } from '@/lib/rate-limit';

const BUCKET_NAME = 'tour-media';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

// Schema for validating multipart form data
const uploadSchema = z.object({
  file: z.any().refine((file) => file instanceof File, 'File is required'),
  alt: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('POST', '/api/admin/upload', 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Apply rate limiting
    const rateLimitResult = await rateLimitAdmin(request, session.user.id);
    if (!rateLimitResult.success) {
      return rateLimitResult.response!;
    }

    // Parse multipart form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const alt = formData.get('alt') as string;

    // Validate input
    if (!file) {
      logHelpers.apiResponse('POST', '/api/admin/upload', 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'No file provided',
          message: 'Please select a file to upload',
        },
        { status: 400 }
      );
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      logHelpers.apiResponse('POST', '/api/admin/upload', 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid file type',
          message: 'Only JPEG, PNG, and WebP images are allowed',
        },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      logHelpers.apiResponse('POST', '/api/admin/upload', 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'File too large',
          message: `File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`,
        },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filename = `${timestamp}-${randomString}.${fileExtension}`;
    const thumbnailFilename = `thumb-${filename}`;

    try {
      // Convert file to buffer
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Process and upload original image
      const { processedBuffer, metadata } = await uploadImage(buffer);

      // Upload original image to MinIO
      await minioClient.putObject(
        BUCKET_NAME,
        `images/${filename}`,
        processedBuffer,
        processedBuffer.length,
        {
          'Content-Type': file.type,
          'Content-Disposition': `inline; filename="${filename}"`,
          'Cache-Control': 'public, max-age=31536000', // 1 year cache
        }
      );

      // Generate and upload thumbnail
      const thumbnailBuffer = await generateThumbnail(processedBuffer, 1200);
      await minioClient.putObject(
        BUCKET_NAME,
        `thumbnails/${thumbnailFilename}`,
        thumbnailBuffer,
        thumbnailBuffer.length,
        {
          'Content-Type': file.type,
          'Content-Disposition': `inline; filename="${thumbnailFilename}"`,
          'Cache-Control': 'public, max-age=31536000', // 1 year cache
        }
      );

      // Generate public URLs
      const imageUrl = `${process.env.MINIO_ENDPOINT ? `http://${process.env.MINIO_ENDPOINT}` : 'http://localhost:9000'}/${BUCKET_NAME}/images/${filename}`;
      const thumbnailUrl = `${process.env.MINIO_ENDPOINT ? `http://${process.env.MINIO_ENDPOINT}` : 'http://localhost:9000'}/${BUCKET_NAME}/thumbnails/${thumbnailFilename}`;

      // Create audit log entry
      await AuditLogger.logImageUploaded(
        session.user.id!,
        `${timestamp}-${randomString}`,
        {
          filename,
          originalFilename: file.name,
          fileSize: file.size,
          processedSize: processedBuffer.length,
          thumbnailSize: thumbnailBuffer.length,
          width: metadata.width,
          height: metadata.height,
          contentType: file.type,
        }
      );

      // Log successful upload
      logHelpers.business('image_uploaded', {
        adminId: session.user.id,
        filename,
        originalSize: file.size,
        processedSize: processedBuffer.length,
        thumbnailSize: thumbnailBuffer.length,
        width: metadata.width,
        height: metadata.height,
      });

      // Prepare response
      const response = {
        id: `${timestamp}-${randomString}`, // Use as temporary ID for frontend
        url: imageUrl,
        thumbnailUrl,
        alt: alt || `Image ${filename}`,
        width: metadata.width,
        height: metadata.height,
        size: processedBuffer.length,
        filename,
        message: 'Image uploaded successfully',
      };

      const duration = Date.now() - startTime;
      logHelpers.apiResponse('POST', '/api/admin/upload', 201, duration);
      logHelpers.performance('image_upload_time', duration);

      return NextResponse.json(response, {
        status: 201,
        headers: rateLimitResult.headers
      });

    } catch (uploadError) {
      // Clean up any partially uploaded files
      try {
        await minioClient.removeObject(BUCKET_NAME, `images/${filename}`);
        await minioClient.removeObject(BUCKET_NAME, `thumbnails/${thumbnailFilename}`);
      } catch (cleanupError) {
        logHelpers.error(cleanupError as Error, {
          context: 'upload_cleanup',
          filename,
        });
      }

      throw uploadError;
    }

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific errors
    if (error instanceof Error) {
      if (error.message.includes('Invalid image format')) {
        logHelpers.apiResponse('POST', '/api/admin/upload', 400, duration);
        return NextResponse.json(
          {
            error: 'Invalid image format',
            message: 'The uploaded file is not a valid image',
          },
          { status: 400 }
        );
      }

      if (error.message.includes('Image too large')) {
        logHelpers.apiResponse('POST', '/api/admin/upload', 413, duration);
        return NextResponse.json(
          {
            error: 'Image dimensions too large',
            message: 'Image dimensions must be reasonable for web use',
          },
          { status: 413 }
        );
      }

      if (error.message.includes('MinIO') || error.message.includes('S3')) {
        logHelpers.apiResponse('POST', '/api/admin/upload', 503, duration);
        return NextResponse.json(
          {
            error: 'Storage service unavailable',
            message: 'Unable to upload image. Please try again later.',
          },
          { status: 503 }
        );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: '/api/admin/upload',
      method: 'POST',
      fileSize: (error as any)?.fileSize,
      fileType: (error as any)?.fileType,
    });
    logHelpers.apiResponse('POST', '/api/admin/upload', 500, duration);

    return NextResponse.json(
      {
        error: 'Upload failed',
        message: 'Failed to upload image. Please try again.',
      },
      { status: 500 }
    );
  }
}

// GET endpoint to list uploaded images (for admin gallery)
export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('GET', '/api/admin/upload', 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50');
    const prefix = searchParams.get('prefix') || 'images/';

    try {
      // List objects from MinIO
      const objects: any[] = [];
      const stream = minioClient.listObjectsV2(BUCKET_NAME, prefix, true);

      for await (const obj of stream) {
        if (obj.name && obj.size && obj.lastModified) {
          const url = `${process.env.MINIO_ENDPOINT ? `http://${process.env.MINIO_ENDPOINT}` : 'http://localhost:9000'}/${BUCKET_NAME}/${obj.name}`;

          objects.push({
            name: obj.name,
            url,
            size: obj.size,
            lastModified: obj.lastModified.toISOString(),
          });
        }

        // Limit results
        if (objects.length >= limit) {
          break;
        }
      }

      // Sort by last modified (newest first)
      objects.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());

      const response = {
        images: objects,
        total: objects.length,
        limit,
      };

      const duration = Date.now() - startTime;
      logHelpers.apiResponse('GET', '/api/admin/upload', 200, duration);

      return NextResponse.json(response);

    } catch (listError) {
      if ((listError as any)?.code === 'NoSuchBucket') {
        logHelpers.apiResponse('GET', '/api/admin/upload', 503, Date.now() - startTime);
        return NextResponse.json(
          {
            error: 'Storage not configured',
            message: 'Image storage is not properly configured',
          },
          { status: 503 }
        );
      }
      throw listError;
    }

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: '/api/admin/upload',
      method: 'GET',
    });
    logHelpers.apiResponse('GET', '/api/admin/upload', 500, duration);

    return NextResponse.json(
      {
        error: 'Failed to list images',
        message: 'Unable to retrieve image list',
      },
      { status: 500 }
    );
  }
}