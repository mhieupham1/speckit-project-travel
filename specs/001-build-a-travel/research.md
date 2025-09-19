# Research: TravelGo Travel Website

**Phase 0 Output** | **Date**: 2025-09-18

## Technology Stack Decisions

### Next.js 14 with App Router
**Decision**: Use Next.js 14 with App Router for SSR/SSG capabilities
**Rationale**:
- App Router provides better performance with React Server Components
- Built-in API routes eliminate need for separate backend
- Excellent SEO support with dynamic metadata
- Server actions provide type-safe client-server communication
**Alternatives considered**:
- Remix (newer, less ecosystem)
- SvelteKit (smaller community)
- Traditional React + Express (more complex setup)

### Prisma ORM with PostgreSQL
**Decision**: Use Prisma as ORM with PostgreSQL 16
**Rationale**:
- Type-safe database access with TypeScript
- Excellent migration system
- Built-in connection pooling
- Strong Next.js integration
**Alternatives considered**:
- Drizzle ORM (newer, less mature)
- TypeORM (more complex configuration)
- Raw SQL (no type safety, more boilerplate)

### MinIO for Object Storage
**Decision**: Use MinIO S3-compatible storage in Docker
**Rationale**:
- S3-compatible API for future cloud migration
- Self-hosted solution for development
- Built-in image processing capabilities
- Docker-friendly deployment
**Alternatives considered**:
- Local filesystem (not scalable)
- AWS S3 (adds cloud dependency for MVP)
- Cloudinary (external service dependency)

### NextAuth for Authentication
**Decision**: Use NextAuth with Credentials provider
**Rationale**:
- Mature authentication library for Next.js
- Supports multiple providers for future expansion
- Built-in session management
- CSRF protection included
**Alternatives considered**:
- Auth0 (external service, overkill for admin-only)
- Custom JWT implementation (security complexity)
- Clerk (external service dependency)

### Tailwind CSS + Headless UI/Radix
**Decision**: Use Tailwind for styling with Headless UI/Radix components
**Rationale**:
- Utility-first approach for rapid development
- Excellent tree-shaking and performance
- Headless components for accessibility
- Strong TypeScript support
**Alternatives considered**:
- Material-UI (heavier bundle, opinionated design)
- Chakra UI (less flexibility)
- Styled Components (runtime overhead)

### Testing Strategy
**Decision**: Jest for unit tests, Playwright for E2E smoke tests
**Rationale**:
- Jest integrates well with Next.js testing environment
- Playwright provides reliable cross-browser testing
- Focus on critical user journeys for E2E
**Alternatives considered**:
- Cypress (more complex setup with Next.js)
- Vitest (newer, less Next.js integration)
- Testing Library only (insufficient for E2E)

## Integration Patterns

### Image Upload and Processing
**Pattern**: Direct upload to MinIO with server-side thumbnail generation
**Implementation**:
- Presigned URLs for secure client uploads
- Server-side Sharp library for 1200px thumbnail generation
- Async processing with job queue for larger images

### Internationalization (i18n)
**Pattern**: Next.js built-in i18n with JSON translation files
**Implementation**:
- Route-based locale detection (/en/tours, /vi/tours)
- Server-side translation loading for performance
- Fallback to English for missing translations

### Database Migration Strategy
**Pattern**: Prisma migrations with seed data
**Implementation**:
- Version-controlled schema changes
- Separate seed script for development data
- Production-safe migration rollback capability

### Performance Optimization
**Pattern**: Static generation for tour listing, ISR for tour details
**Implementation**:
- Static generation of tour listing pages with revalidation
- Incremental Static Regeneration for tour detail pages
- Edge caching for image thumbnails

### Admin Audit Logging
**Pattern**: Middleware-based activity logging
**Implementation**:
- Custom middleware to intercept admin actions
- Structured logging with Pino to JSON format
- Include user ID, action type, affected resources, timestamp

## Best Practices Applied

### Security
- Input validation with Zod schemas on both client and server
- CSRF protection via NextAuth
- Role-based access control middleware for admin routes
- Rate limiting on booking endpoints to prevent spam

### Performance
- Image optimization with Next.js Image component
- Database connection pooling via Prisma
- Static asset optimization and caching
- Bundle analysis and code splitting

### Developer Experience
- TypeScript strict mode for type safety
- ESLint and Prettier for code consistency
- Husky pre-commit hooks with lint-staged
- Docker Compose for consistent development environment

### Data Integrity
- Foreign key constraints in database schema
- Transaction support for multi-table operations
- Soft deletes for tours with existing bookings
- Data validation at multiple layers (client, server, database)

## Architecture Decisions

### Monolithic Next.js Application
**Decision**: Single Next.js application handling both frontend and API
**Rationale**: Simplified deployment, shared TypeScript types, faster development for MVP scope
**Trade-offs**: Less scalable than microservices, but appropriate for current scope

### Email Integration
**Decision**: Webhook-based email system with provider abstraction
**Rationale**: Allows future integration with any email service without code changes
**Implementation**: Event-driven system with retry mechanism for reliability

## Research Complete
All technical unknowns have been resolved. No NEEDS CLARIFICATION items remain from the technical context. The architecture supports all functional requirements while maintaining performance constraints.