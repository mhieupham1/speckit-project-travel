import { logger } from './logger';

export type EmailTemplate =
  | 'booking_confirmation'
  | 'booking_status_update'
  | 'admin_notification'
  | 'password_reset'
  | 'welcome';

export interface EmailData {
  to: string;
  subject: string;
  template: EmailTemplate;
  data: Record<string, any>;
  from?: string;
  replyTo?: string;
}

export interface BookingConfirmationData {
  customerName: string;
  bookingCode: string;
  tourTitle: string;
  departureDate: string;
  totalPassengers: number;
  adults: number;
  children: number;
  customerEmail: string;
  notes?: string;
}

export interface BookingStatusUpdateData {
  customerName: string;
  bookingCode: string;
  tourTitle: string;
  oldStatus: string;
  newStatus: string;
  customerEmail: string;
  adminMessage?: string;
}

export interface AdminNotificationData {
  subject: string;
  message: string;
  bookingId?: string;
  tourId?: string;
  urgency: 'low' | 'medium' | 'high';
}

export class EmailService {
  private static readonly FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@travelgo.com';
  private static readonly ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@travelgo.com';

  static async sendEmail(emailData: EmailData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      logger.info('Email notification (stubbed)', {
        to: emailData.to,
        subject: emailData.subject,
        template: emailData.template,
        from: emailData.from || this.FROM_EMAIL,
        hasData: !!emailData.data,
        dataKeys: Object.keys(emailData.data),
      });

      // TODO: Replace with actual email provider implementation
      // Examples: SendGrid, AWS SES, Mailgun, Resend, etc.

      // Simulate email sending delay
      await new Promise(resolve => setTimeout(resolve, 100));

      // Simulate random failure (5% chance) for testing error handling
      if (Math.random() < 0.05) {
        throw new Error('Simulated email provider error');
      }

      const mockMessageId = `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      logger.info('Email sent successfully (stubbed)', {
        to: emailData.to,
        template: emailData.template,
        messageId: mockMessageId,
      });

      return {
        success: true,
        messageId: mockMessageId,
      };

    } catch (error) {
      logger.error('Failed to send email', {
        error,
        emailData: {
          to: emailData.to,
          subject: emailData.subject,
          template: emailData.template,
        },
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown email error',
      };
    }
  }

  static async sendBookingConfirmation(data: BookingConfirmationData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const emailData: EmailData = {
      to: data.customerEmail,
      subject: `Booking Confirmation - ${data.tourTitle}`,
      template: 'booking_confirmation',
      data: {
        customerName: data.customerName,
        bookingCode: data.bookingCode,
        tourTitle: data.tourTitle,
        departureDate: data.departureDate,
        totalPassengers: data.totalPassengers,
        adults: data.adults,
        children: data.children,
        notes: data.notes,
      },
    };

    return this.sendEmail(emailData);
  }

  static async sendBookingStatusUpdate(data: BookingStatusUpdateData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const emailData: EmailData = {
      to: data.customerEmail,
      subject: `Booking ${data.newStatus.toLowerCase()} - ${data.tourTitle}`,
      template: 'booking_status_update',
      data: {
        customerName: data.customerName,
        bookingCode: data.bookingCode,
        tourTitle: data.tourTitle,
        oldStatus: data.oldStatus,
        newStatus: data.newStatus,
        adminMessage: data.adminMessage,
      },
    };

    return this.sendEmail(emailData);
  }

  static async sendAdminNotification(data: AdminNotificationData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const emailData: EmailData = {
      to: this.ADMIN_EMAIL,
      subject: `[${data.urgency.toUpperCase()}] ${data.subject}`,
      template: 'admin_notification',
      data: {
        message: data.message,
        urgency: data.urgency,
        bookingId: data.bookingId,
        tourId: data.tourId,
        timestamp: new Date().toISOString(),
      },
    };

    return this.sendEmail(emailData);
  }

  static async sendWelcomeEmail(email: string, name: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const emailData: EmailData = {
      to: email,
      subject: 'Welcome to TravelGo',
      template: 'welcome',
      data: {
        name,
        companyName: 'TravelGo',
        websiteUrl: process.env.NEXTAUTH_URL || 'http://localhost:3000',
      },
    };

    return this.sendEmail(emailData);
  }

  static getTemplateContent(template: EmailTemplate, data: Record<string, any>): { subject: string; html: string; text: string } {
    switch (template) {
      case 'booking_confirmation':
        return {
          subject: `Booking Confirmation - ${data.tourTitle}`,
          html: `
            <h1>Booking Confirmation</h1>
            <p>Dear ${data.customerName},</p>
            <p>Thank you for your booking! Here are your booking details:</p>
            <ul>
              <li><strong>Booking Code:</strong> ${data.bookingCode}</li>
              <li><strong>Tour:</strong> ${data.tourTitle}</li>
              <li><strong>Departure Date:</strong> ${data.departureDate}</li>
              <li><strong>Passengers:</strong> ${data.adults} adults, ${data.children} children</li>
              ${data.notes ? `<li><strong>Notes:</strong> ${data.notes}</li>` : ''}
            </ul>
            <p>We will contact you soon with further details.</p>
            <p>Best regards,<br>TravelGo Team</p>
          `,
          text: `
Booking Confirmation

Dear ${data.customerName},

Thank you for your booking! Here are your booking details:

Booking Code: ${data.bookingCode}
Tour: ${data.tourTitle}
Departure Date: ${data.departureDate}
Passengers: ${data.adults} adults, ${data.children} children
${data.notes ? `Notes: ${data.notes}` : ''}

We will contact you soon with further details.

Best regards,
TravelGo Team
          `,
        };

      case 'booking_status_update':
        return {
          subject: `Booking ${data.newStatus.toLowerCase()} - ${data.tourTitle}`,
          html: `
            <h1>Booking Status Update</h1>
            <p>Dear ${data.customerName},</p>
            <p>Your booking status has been updated:</p>
            <ul>
              <li><strong>Booking Code:</strong> ${data.bookingCode}</li>
              <li><strong>Tour:</strong> ${data.tourTitle}</li>
              <li><strong>Previous Status:</strong> ${data.oldStatus}</li>
              <li><strong>New Status:</strong> ${data.newStatus}</li>
              ${data.adminMessage ? `<li><strong>Message:</strong> ${data.adminMessage}</li>` : ''}
            </ul>
            <p>Best regards,<br>TravelGo Team</p>
          `,
          text: `
Booking Status Update

Dear ${data.customerName},

Your booking status has been updated:

Booking Code: ${data.bookingCode}
Tour: ${data.tourTitle}
Previous Status: ${data.oldStatus}
New Status: ${data.newStatus}
${data.adminMessage ? `Message: ${data.adminMessage}` : ''}

Best regards,
TravelGo Team
          `,
        };

      case 'admin_notification':
        return {
          subject: `[${data.urgency.toUpperCase()}] ${data.subject}`,
          html: `
            <h1>Admin Notification</h1>
            <p><strong>Urgency:</strong> ${data.urgency.toUpperCase()}</p>
            <p><strong>Message:</strong> ${data.message}</p>
            ${data.bookingId ? `<p><strong>Booking ID:</strong> ${data.bookingId}</p>` : ''}
            ${data.tourId ? `<p><strong>Tour ID:</strong> ${data.tourId}</p>` : ''}
            <p><strong>Timestamp:</strong> ${data.timestamp}</p>
          `,
          text: `
Admin Notification

Urgency: ${data.urgency.toUpperCase()}
Message: ${data.message}
${data.bookingId ? `Booking ID: ${data.bookingId}` : ''}
${data.tourId ? `Tour ID: ${data.tourId}` : ''}
Timestamp: ${data.timestamp}
          `,
        };

      case 'welcome':
        return {
          subject: `Welcome to ${data.companyName}`,
          html: `
            <h1>Welcome to ${data.companyName}!</h1>
            <p>Dear ${data.name},</p>
            <p>Welcome to TravelGo! We're excited to help you discover amazing travel experiences.</p>
            <p>Browse our tours and start planning your next adventure at: <a href="${data.websiteUrl}">${data.websiteUrl}</a></p>
            <p>Best regards,<br>TravelGo Team</p>
          `,
          text: `
Welcome to ${data.companyName}!

Dear ${data.name},

Welcome to TravelGo! We're excited to help you discover amazing travel experiences.

Browse our tours and start planning your next adventure at: ${data.websiteUrl}

Best regards,
TravelGo Team
          `,
        };

      case 'password_reset':
        return {
          subject: 'Password Reset Request',
          html: `
            <h1>Password Reset</h1>
            <p>Dear ${data.name},</p>
            <p>You requested a password reset. Click the link below to reset your password:</p>
            <p><a href="${data.resetUrl}">Reset Password</a></p>
            <p>This link will expire in 1 hour.</p>
            <p>If you didn't request this, please ignore this email.</p>
            <p>Best regards,<br>TravelGo Team</p>
          `,
          text: `
Password Reset

Dear ${data.name},

You requested a password reset. Copy and paste this link to reset your password:
${data.resetUrl}

This link will expire in 1 hour.

If you didn't request this, please ignore this email.

Best regards,
TravelGo Team
          `,
        };

      default:
        return {
          subject: 'Notification from TravelGo',
          html: '<p>This is a notification from TravelGo.</p>',
          text: 'This is a notification from TravelGo.',
        };
    }
  }

  static async sendBulkEmails(emails: EmailData[]): Promise<Array<{ success: boolean; messageId?: string; error?: string; email: string }>> {
    const results = await Promise.allSettled(
      emails.map(async (emailData) => {
        const result = await this.sendEmail(emailData);
        return { ...result, email: emailData.to };
      })
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          success: false,
          error: result.reason?.message || 'Unknown error',
          email: emails[index].to,
        };
      }
    });
  }

  static validateEmailAddress(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

export default EmailService;