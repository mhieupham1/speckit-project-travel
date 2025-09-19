import { z } from 'zod';

// Base validation helpers
const uuidSchema = z.string().uuid('Invalid UUID format');
const slugSchema = z
  .string()
  .min(1, 'Slug is required')
  .max(200, 'Slug must be less than 200 characters')
  .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens');

const emailSchema = z
  .string()
  .email('Invalid email format')
  .min(1, 'Email is required')
  .max(255, 'Email must be less than 255 characters');

const phoneSchema = z
  .string()
  .min(1, 'Phone number is required')
  .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format');

const positiveIntSchema = z.number().int().positive();
const nonNegativeIntSchema = z.number().int().min(0);
const positiveDecimalSchema = z.number().positive();

// User schemas
export const userCreateSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),
  role: z.enum(['ADMIN']).default('ADMIN'),
});

export const userLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const userUpdateSchema = userCreateSchema.partial();

// Location schemas
export const locationCreateSchema = z.object({
  name: z
    .string()
    .min(1, 'Location name is required')
    .max(100, 'Location name must be less than 100 characters'),
  country: z
    .string()
    .min(1, 'Country is required')
    .max(100, 'Country must be less than 100 characters'),
  slug: slugSchema,
});

export const locationUpdateSchema = locationCreateSchema.partial();

// Tour schemas
export const tourCreateSchema = z.object({
  slug: slugSchema,
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters'),
  summary: z
    .string()
    .min(1, 'Summary is required')
    .max(500, 'Summary must be less than 500 characters'),
  descriptionMd: z
    .string()
    .min(1, 'Description is required'),
  basePrice: positiveDecimalSchema.refine(
    (val) => Number.isFinite(val) && val > 0,
    'Base price must be a positive number'
  ),
  currency: z
    .string()
    .length(3, 'Currency must be 3 characters')
    .default('USD'),
  durationDays: positiveIntSchema.refine(
    (val) => val >= 1,
    'Duration must be at least 1 day'
  ),
  isActive: z.boolean().default(true),
  locationIds: z
    .array(uuidSchema)
    .min(1, 'At least one location is required')
    .max(10, 'Maximum 10 locations allowed'),
});

export const tourUpdateSchema = tourCreateSchema.partial().extend({
  slug: slugSchema.optional(), // Slug cannot be updated
});

export const tourQuerySchema = z.object({
  search: z.string().optional(),
  location: slugSchema.optional(),
  minPrice: z
    .string()
    .transform((val) => parseFloat(val))
    .refine((val) => !isNaN(val) && val >= 0, 'Invalid minimum price')
    .optional(),
  maxPrice: z
    .string()
    .transform((val) => parseFloat(val))
    .refine((val) => !isNaN(val) && val >= 0, 'Invalid maximum price')
    .optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date >= new Date();
    }, 'Date must be in the future')
    .optional(),
  page: z
    .string()
    .transform((val) => parseInt(val))
    .refine((val) => !isNaN(val) && val >= 1, 'Page must be at least 1')
    .default('1'),
  limit: z
    .string()
    .transform((val) => parseInt(val))
    .refine((val) => !isNaN(val) && val >= 1 && val <= 50, 'Limit must be between 1 and 50')
    .default('12'),
});

// Departure schemas
export const departureCreateSchema = z.object({
  tourId: uuidSchema,
  departDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date > new Date();
    }, 'Departure date must be in the future'),
  seatsTotal: positiveIntSchema.refine(
    (val) => val >= 1,
    'Total seats must be at least 1'
  ),
  priceOverride: positiveDecimalSchema.optional(),
});

export const departureUpdateSchema = departureCreateSchema.partial().extend({
  seatsLeft: nonNegativeIntSchema
    .refine((val) => val >= 0, 'Seats left cannot be negative')
    .optional(),
});

// Image schemas
export const imageUploadSchema = z.object({
  tourId: uuidSchema,
  alt: z
    .string()
    .min(1, 'Alt text is required')
    .max(200, 'Alt text must be less than 200 characters'),
  orderIndex: z
    .number()
    .int()
    .min(0, 'Order index must be non-negative')
    .max(9, 'Order index must be less than 10')
    .optional(),
});

export const imageUpdateSchema = z.object({
  alt: z
    .string()
    .min(1, 'Alt text is required')
    .max(200, 'Alt text must be less than 200 characters')
    .optional(),
  orderIndex: z
    .number()
    .int()
    .min(0, 'Order index must be non-negative')
    .max(9, 'Order index must be less than 10')
    .optional(),
});

// Booking schemas
export const bookingCreateSchema = z.object({
  tourId: uuidSchema,
  departureId: uuidSchema,
  fullName: z
    .string()
    .min(1, 'Full name is required')
    .max(100, 'Full name must be less than 100 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Full name contains invalid characters'),
  email: emailSchema,
  phone: phoneSchema,
  adults: positiveIntSchema.refine(
    (val) => val >= 1 && val <= 20,
    'Adults must be between 1 and 20'
  ),
  children: nonNegativeIntSchema.refine(
    (val) => val >= 0 && val <= 20,
    'Children must be between 0 and 20'
  ),
  notes: z
    .string()
    .max(1000, 'Notes must be less than 1000 characters')
    .optional(),
});

export const bookingUpdateSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED']),
  notes: z
    .string()
    .max(1000, 'Notes must be less than 1000 characters')
    .optional(),
});

// Admin tour status filter
export const adminTourFilterSchema = z.object({
  status: z
    .enum(['active', 'inactive', 'all'])
    .default('all'),
});

// File upload schemas
export const fileUploadSchema = z.object({
  file: z.instanceof(File, 'File is required'),
  maxSize: z.number().default(5 * 1024 * 1024), // 5MB default
  allowedTypes: z
    .array(z.string())
    .default(['image/jpeg', 'image/png', 'image/webp']),
});

// Pagination schema
export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(12),
});

// Search schema
export const searchSchema = z.object({
  query: z.string().min(1).max(100).optional(),
  filters: z.record(z.any()).optional(),
});

// Audit log schema
export const auditLogCreateSchema = z.object({
  userId: uuidSchema,
  action: z.string().min(1).max(50),
  entityType: z.string().min(1).max(50),
  entityId: uuidSchema,
  oldValues: z.record(z.any()).optional(),
  newValues: z.record(z.any()).optional(),
});

// Type exports for use in components and API routes
export type UserCreate = z.infer<typeof userCreateSchema>;
export type UserLogin = z.infer<typeof userLoginSchema>;
export type UserUpdate = z.infer<typeof userUpdateSchema>;

export type LocationCreate = z.infer<typeof locationCreateSchema>;
export type LocationUpdate = z.infer<typeof locationUpdateSchema>;

export type TourCreate = z.infer<typeof tourCreateSchema>;
export type TourUpdate = z.infer<typeof tourUpdateSchema>;
export type TourQuery = z.infer<typeof tourQuerySchema>;

export type DepartureCreate = z.infer<typeof departureCreateSchema>;
export type DepartureUpdate = z.infer<typeof departureUpdateSchema>;

export type ImageUpload = z.infer<typeof imageUploadSchema>;
export type ImageUpdate = z.infer<typeof imageUpdateSchema>;

export type BookingCreate = z.infer<typeof bookingCreateSchema>;
export type BookingUpdate = z.infer<typeof bookingUpdateSchema>;

export type AdminTourFilter = z.infer<typeof adminTourFilterSchema>;
export type FileUpload = z.infer<typeof fileUploadSchema>;
export type Pagination = z.infer<typeof paginationSchema>;
export type Search = z.infer<typeof searchSchema>;
export type AuditLogCreate = z.infer<typeof auditLogCreateSchema>;

// Validation error helper
export interface ValidationError {
  field: string;
  message: string;
}

export function formatZodError(error: z.ZodError): ValidationError[] {
  return error.errors.map((err) => ({
    field: err.path.join('.'),
    message: err.message,
  }));
}

// Custom validation functions
export function validateImageFile(file: File): ValidationError[] {
  const errors: ValidationError[] = [];

  // Check file size (5MB max)
  if (file.size > 5 * 1024 * 1024) {
    errors.push({
      field: 'file',
      message: 'File size must be less than 5MB',
    });
  }

  // Check file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    errors.push({
      field: 'file',
      message: 'File must be a JPEG, PNG, or WebP image',
    });
  }

  return errors;
}

export function validateTourSeats(
  adults: number,
  children: number,
  seatsAvailable: number
): ValidationError[] {
  const errors: ValidationError[] = [];
  const totalPassengers = adults + children;

  if (totalPassengers > seatsAvailable) {
    errors.push({
      field: 'adults',
      message: `Not enough seats available. Requested: ${totalPassengers}, Available: ${seatsAvailable}`,
    });
  }

  if (totalPassengers > 50) {
    errors.push({
      field: 'adults',
      message: 'Maximum 50 passengers per booking',
    });
  }

  return errors;
}