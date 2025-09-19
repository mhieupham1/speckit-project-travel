import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

const prisma = new PrismaClient();

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'UPLOAD' | 'APPROVE' | 'REJECT';
export type AuditEntityType = 'Tour' | 'Departure' | 'Booking' | 'User' | 'Image' | 'Location' | 'System';

export interface AuditLogEntry {
  userId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditLogger {
  /**
   * Log an admin action to the database and application logs
   */
  static async log(entry: AuditLogEntry): Promise<void> {
    try {
      // Store in database
      await prisma.auditLog.create({
        data: {
          userId: entry.userId,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId || null,
          oldValues: entry.oldValues ? JSON.stringify(entry.oldValues) : null,
          newValues: entry.newValues ? JSON.stringify(entry.newValues) : null,
          metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
          ipAddress: entry.ipAddress || null,
          userAgent: entry.userAgent || null,
        },
      });

      // Log to application logs for real-time monitoring
      logger.info('Admin action logged', {
        audit: true,
        userId: entry.userId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
        hasOldValues: !!entry.oldValues,
        hasNewValues: !!entry.newValues,
        metadata: entry.metadata,
      });
    } catch (error) {
      // Critical: Audit logging failure should be logged but not block the operation
      logger.error('Failed to create audit log entry', {
        error,
        entry,
      });
    }
  }

  /**
   * Log tour creation
   */
  static async logTourCreated(
    userId: string,
    tourId: string,
    tourData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'CREATE',
      entityType: 'Tour',
      entityId: tourId,
      newValues: tourData,
      metadata,
    });
  }

  /**
   * Log tour update
   */
  static async logTourUpdated(
    userId: string,
    tourId: string,
    oldData: Record<string, any>,
    newData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'UPDATE',
      entityType: 'Tour',
      entityId: tourId,
      oldValues: oldData,
      newValues: newData,
      metadata,
    });
  }

  /**
   * Log tour deletion
   */
  static async logTourDeleted(
    userId: string,
    tourId: string,
    tourData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'DELETE',
      entityType: 'Tour',
      entityId: tourId,
      oldValues: tourData,
      metadata,
    });
  }

  /**
   * Log departure creation
   */
  static async logDepartureCreated(
    userId: string,
    departureId: string,
    departureData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'CREATE',
      entityType: 'Departure',
      entityId: departureId,
      newValues: departureData,
      metadata,
    });
  }

  /**
   * Log departure update
   */
  static async logDepartureUpdated(
    userId: string,
    departureId: string,
    oldData: Record<string, any>,
    newData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'UPDATE',
      entityType: 'Departure',
      entityId: departureId,
      oldValues: oldData,
      newValues: newData,
      metadata,
    });
  }

  /**
   * Log departure deletion
   */
  static async logDepartureDeleted(
    userId: string,
    departureId: string,
    departureData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'DELETE',
      entityType: 'Departure',
      entityId: departureId,
      oldValues: departureData,
      metadata,
    });
  }

  /**
   * Log booking status update
   */
  static async logBookingStatusUpdated(
    userId: string,
    bookingId: string,
    oldStatus: string,
    newStatus: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'UPDATE',
      entityType: 'Booking',
      entityId: bookingId,
      oldValues: { status: oldStatus },
      newValues: { status: newStatus },
      metadata,
    });
  }

  /**
   * Log image upload
   */
  static async logImageUploaded(
    userId: string,
    imageId: string,
    imageData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'UPLOAD',
      entityType: 'Image',
      entityId: imageId,
      newValues: imageData,
      metadata,
    });
  }

  /**
   * Log admin login
   */
  static async logAdminLogin(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'LOGIN',
      entityType: 'System',
      ipAddress,
      userAgent,
      metadata,
    });
  }

  /**
   * Log admin logout
   */
  static async logAdminLogout(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    await this.log({
      userId,
      action: 'LOGOUT',
      entityType: 'System',
      ipAddress,
      userAgent,
      metadata,
    });
  }

  /**
   * Get audit log entries with pagination and filtering
   */
  static async getAuditLogs(options: {
    userId?: string;
    action?: AuditAction;
    entityType?: AuditEntityType;
    entityId?: string;
    startDate?: Date;
    endDate?: Date;
    page?: number;
    limit?: number;
  }) {
    const {
      userId,
      action,
      entityType,
      entityId,
      startDate,
      endDate,
      page = 1,
      limit = 50,
    } = options;

    const where: any = {};

    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const skip = (page - 1) * limit;

    try {
      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                email: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),

        prisma.auditLog.count({ where }),
      ]);

      return {
        logs: logs.map(log => ({
          ...log,
          oldValues: log.oldValues ? JSON.parse(log.oldValues) : null,
          newValues: log.newValues ? JSON.parse(log.newValues) : null,
          metadata: log.metadata ? JSON.parse(log.metadata) : null,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      };
    } catch (error) {
      logger.error('Failed to retrieve audit logs', { error, options });
      throw error;
    }
  }

  /**
   * Get audit statistics
   */
  static async getAuditStats(options: {
    startDate?: Date;
    endDate?: Date;
    userId?: string;
  }) {
    const { startDate, endDate, userId } = options;

    const where: any = {};
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    try {
      const [actionStats, entityStats, totalCount] = await Promise.all([
        // Group by action
        prisma.auditLog.groupBy({
          by: ['action'],
          where,
          _count: {
            action: true,
          },
        }),

        // Group by entity type
        prisma.auditLog.groupBy({
          by: ['entityType'],
          where,
          _count: {
            entityType: true,
          },
        }),

        // Total count
        prisma.auditLog.count({ where }),
      ]);

      return {
        totalActions: totalCount,
        actionBreakdown: actionStats.reduce((acc, stat) => {
          acc[stat.action] = stat._count.action;
          return acc;
        }, {} as Record<string, number>),
        entityBreakdown: entityStats.reduce((acc, stat) => {
          acc[stat.entityType] = stat._count.entityType;
          return acc;
        }, {} as Record<string, number>),
      };
    } catch (error) {
      logger.error('Failed to retrieve audit statistics', { error, options });
      throw error;
    }
  }
}

export default AuditLogger;