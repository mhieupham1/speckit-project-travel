import sharp from 'sharp';
import { logger } from './logger';

export interface ImageProcessingOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

export interface ProcessedImage {
  buffer: Buffer;
  width: number;
  height: number;
  format: string;
  size: number;
}

/**
 * Process and resize image using Sharp
 */
export async function processImage(
  inputBuffer: Buffer,
  options: ImageProcessingOptions = {}
): Promise<ProcessedImage> {
  try {
    const {
      width = 1200,
      height,
      quality = 85,
      format = 'jpeg',
      fit = 'inside',
    } = options;

    logger.info(`Processing image: ${width}x${height || 'auto'}, format: ${format}, quality: ${quality}`);

    let pipeline = sharp(inputBuffer);

    // Resize image
    if (width || height) {
      pipeline = pipeline.resize({
        width,
        height,
        fit,
        withoutEnlargement: true, // Don't upscale small images
      });
    }

    // Set format and quality
    switch (format) {
      case 'jpeg':
        pipeline = pipeline.jpeg({ quality, progressive: true });
        break;
      case 'png':
        pipeline = pipeline.png({ quality, progressive: true });
        break;
      case 'webp':
        pipeline = pipeline.webp({ quality });
        break;
    }

    // Process the image
    const processedBuffer = await pipeline.toBuffer();
    const metadata = await sharp(processedBuffer).metadata();

    const result: ProcessedImage = {
      buffer: processedBuffer,
      width: metadata.width || 0,
      height: metadata.height || 0,
      format: metadata.format || format,
      size: processedBuffer.length,
    };

    logger.info(`Image processed successfully: ${result.width}x${result.height}, ${result.size} bytes`);

    return result;
  } catch (error) {
    logger.error('Failed to process image:', error);
    throw new Error('Image processing failed');
  }
}

/**
 * Generate thumbnail from image
 */
export async function generateThumbnail(
  inputBuffer: Buffer,
  size = 300
): Promise<ProcessedImage> {
  return processImage(inputBuffer, {
    width: size,
    height: size,
    fit: 'cover',
    quality: 80,
    format: 'jpeg',
  });
}

/**
 * Create multiple image sizes
 */
export async function createImageSizes(
  inputBuffer: Buffer,
  sizes: { name: string; width: number; height?: number }[]
): Promise<Record<string, ProcessedImage>> {
  const results: Record<string, ProcessedImage> = {};

  try {
    await Promise.all(
      sizes.map(async (size) => {
        const processed = await processImage(inputBuffer, {
          width: size.width,
          height: size.height,
          quality: 85,
          format: 'jpeg',
        });
        results[size.name] = processed;
      })
    );

    return results;
  } catch (error) {
    logger.error('Failed to create image sizes:', error);
    throw error;
  }
}

/**
 * Optimize image for web
 */
export async function optimizeForWeb(inputBuffer: Buffer): Promise<{
  original: ProcessedImage;
  thumbnail: ProcessedImage;
  webp?: ProcessedImage;
}> {
  try {
    // Create optimized version (1200px max width)
    const original = await processImage(inputBuffer, {
      width: 1200,
      quality: 85,
      format: 'jpeg',
    });

    // Create thumbnail (300px)
    const thumbnail = await generateThumbnail(inputBuffer, 300);

    // Create WebP version for modern browsers
    let webp: ProcessedImage | undefined;
    try {
      webp = await processImage(inputBuffer, {
        width: 1200,
        quality: 80,
        format: 'webp',
      });
    } catch (webpError) {
      logger.warn('WebP generation failed, skipping:', webpError);
    }

    return { original, thumbnail, webp };
  } catch (error) {
    logger.error('Failed to optimize image for web:', error);
    throw error;
  }
}

/**
 * Validate image file
 */
export async function validateImage(inputBuffer: Buffer): Promise<{
  isValid: boolean;
  metadata?: sharp.Metadata;
  error?: string;
}> {
  try {
    const metadata = await sharp(inputBuffer).metadata();

    // Check if it's a valid image
    if (!metadata.format) {
      return {
        isValid: false,
        error: 'Invalid image format',
      };
    }

    // Check supported formats
    const supportedFormats = ['jpeg', 'jpg', 'png', 'webp'];
    if (!supportedFormats.includes(metadata.format)) {
      return {
        isValid: false,
        error: `Unsupported format: ${metadata.format}`,
      };
    }

    // Check dimensions
    if (!metadata.width || !metadata.height) {
      return {
        isValid: false,
        error: 'Could not determine image dimensions',
      };
    }

    // Check minimum dimensions
    if (metadata.width < 100 || metadata.height < 100) {
      return {
        isValid: false,
        error: 'Image too small (minimum 100x100 pixels)',
      };
    }

    // Check maximum dimensions
    if (metadata.width > 10000 || metadata.height > 10000) {
      return {
        isValid: false,
        error: 'Image too large (maximum 10000x10000 pixels)',
      };
    }

    return {
      isValid: true,
      metadata,
    };
  } catch (error) {
    return {
      isValid: false,
      error: 'Failed to validate image',
    };
  }
}

/**
 * Extract image metadata for database storage
 */
export async function extractImageMetadata(inputBuffer: Buffer): Promise<{
  width: number;
  height: number;
  format: string;
  size: number;
}> {
  try {
    const metadata = await sharp(inputBuffer).metadata();

    return {
      width: metadata.width || 0,
      height: metadata.height || 0,
      format: metadata.format || 'unknown',
      size: inputBuffer.length,
    };
  } catch (error) {
    logger.error('Failed to extract image metadata:', error);
    throw error;
  }
}