import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

const prisma = new PrismaClient();

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: {
          label: 'Email',
          type: 'email',
          placeholder: 'admin@travelgo.com',
        },
        password: {
          label: 'Password',
          type: 'password',
        },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          logger.warn('Missing credentials in auth attempt');
          return null;
        }

        try {
          // Find user by email
          const user = await prisma.user.findUnique({
            where: {
              email: credentials.email.toLowerCase(),
            },
          });

          if (!user) {
            logger.warn(`Auth attempt with non-existent email: ${credentials.email}`);
            return null;
          }

          // Verify password
          const isValidPassword = await bcrypt.compare(
            credentials.password,
            user.passwordHash
          );

          if (!isValidPassword) {
            logger.warn(`Invalid password attempt for user: ${credentials.email}`);
            return null;
          }

          logger.info(`Successful auth for user: ${user.email}`);

          // Return user object (will be encoded in JWT)
          return {
            id: user.id,
            email: user.email,
            role: user.role,
          };
        } catch (error) {
          logger.error('Auth error:', error);
          return null;
        }
      },
    }),
  ],
  pages: {
    signIn: '/admin/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    maxAge: 24 * 60 * 60, // 24 hours
  },
  callbacks: {
    async jwt({ token, user }) {
      // Persist user data in JWT token
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      // Send properties to the client
      if (token) {
        session.user = {
          id: token.id as string,
          email: token.email as string,
          role: token.role as string,
        };
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Redirect to admin dashboard after login
      if (url === '/admin/login') {
        return `${baseUrl}/admin/tours`;
      }
      // Allow relative callback URLs
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`;
      }
      // Allow callback URLs on the same origin
      if (new URL(url).origin === baseUrl) {
        return url;
      }
      return baseUrl;
    },
  },
  events: {
    async signIn({ user, account, profile, isNewUser }) {
      logger.info(`User signed in: ${user.email}`);
    },
    async signOut({ session, token }) {
      logger.info(`User signed out: ${token?.email || 'unknown'}`);
    },
  },
  debug: process.env.NODE_ENV === 'development',
};

/**
 * Get current user session server-side
 */
export async function getCurrentUser() {
  // This would be used in server components and API routes
  // Implementation depends on how we access the session
  // For now, this is a placeholder
  return null;
}

/**
 * Check if user has admin role
 */
export function isAdmin(user: { role?: string } | null): boolean {
  return user?.role === 'ADMIN';
}

/**
 * Middleware helper to check admin access
 */
export function requireAdmin(user: { role?: string } | null) {
  if (!user || !isAdmin(user)) {
    throw new Error('Admin access required');
  }
}

/**
 * Hash password for user creation
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Verify password against hash
 */
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}