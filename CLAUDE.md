# Claude Code Context - TravelGo Travel Website

## Project Overview
TravelGo is a travel website for individual customers to browse and book tours, with an admin panel for tour management. Built with Next.js 14, PostgreSQL, MinIO, and Docker.

## Tech Stack
**Frontend/Backend**: Next.js 14 (App Router, TypeScript), server actions/route handlers
**Database**: PostgreSQL 16 with Prisma ORM
**Storage**: MinIO S3-compatible object storage (bucket: "tour-media")
**Auth**: NextAuth with Credentials provider, bcrypt password hashing
**UI**: Tailwind CSS, Headless UI/Radix components
**Validation**: Zod schemas for client/server validation
**Logging**: Pino structured logging
**Testing**: Jest (unit), Playwright (E2E smoke tests)
**DevOps**: Docker Compose with web, db, minio, minio-console services

## Key Features
- Public tour listing with filters (destination, price, departure date)
- Tour detail pages with image galleries and booking forms
- Admin CRUD for tours, departures, and image management
- Booking system with email notifications (stubbed/provider-agnostic)
- Performance: TTFB < 500ms, Lighthouse ≥ 85
- i18n infrastructure for Vietnamese/English
- Audit logging for admin actions

## Project Structure
```
/
├── src/app/                    # Next.js App Router pages
│   ├── (admin)/               # Admin area (route group)
│   ├── api/                   # API route handlers
│   └── [locale]/              # i18n routes
├── src/components/            # React components
├── src/lib/                   # Utilities and configurations
├── prisma/                    # Database schema and migrations
├── public/                    # Static assets
├── specs/001-build-a-travel/  # Current feature specifications
└── docker-compose.yml         # Development services

```

## Data Model Key Entities
- **User**: Admin authentication (email, password_hash, role)
- **Tour**: Travel packages (title, description_md, base_price, duration_days, is_active)
- **Location**: Destinations (name, country, slug)
- **TourLocation**: Many-to-many tours ↔ locations
- **Departure**: Tour dates (depart_date, seats_total, seats_left, price_override)
- **Image**: Tour photos (url, alt, width, height, order_index, max 10 per tour)
- **Booking**: Customer requests (full_name, email, phone, adults, children, notes, status)
- **AuditLog**: Admin action tracking (action, entity_type, old_values, new_values)

## API Endpoints
**Public**:
- `GET /api/tours` - List tours with filtering/pagination
- `GET /api/tours/[slug]` - Tour details
- `POST /api/bookings` - Create booking

**Admin** (NextAuth protected):
- `GET/POST /api/admin/tours` - Tour CRUD
- `GET/PUT/DELETE /api/admin/tours/[id]` - Tour management
- `GET/POST /api/admin/tours/[tourId]/departures` - Departure management
- `PUT/DELETE /api/admin/departures/[id]` - Departure updates
- `POST /api/admin/upload` - Image upload to MinIO

## Development Commands
- `make dev` or `pnpm dev:docker` - Start all services
- `pnpm dev` - Next.js development server only
- `pnpm build` - Production build
- `pnpm lint` - ESLint check
- `pnpm test` - Jest unit tests
- `pnpm test:e2e` - Playwright E2E tests

## Environment Setup
Required `.env` variables:
```
DATABASE_URL="postgresql://user:password@localhost:5432/travelgo"
MINIO_ENDPOINT="localhost:9000"
MINIO_ACCESS_KEY="minioadmin"
MINIO_SECRET_KEY="minioadmin"
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

## Performance Constraints
- Tour listing TTFB must be < 500ms on dev machine
- Desktop Lighthouse Performance score ≥ 85
- Image thumbnails generated at 1200px width
- Maximum 10 images per tour

## Security Requirements
- Admin area access restricted to authenticated users
- All admin actions logged for audit trail
- Client AND server-side validation on all forms
- Rate limiting on booking endpoints
- CSRF protection via NextAuth

## Recent Feature: 001-build-a-travel
**Status**: Planning phase complete
**Files Created**:
- `/specs/001-build-a-travel/spec.md` - Feature specification
- `/specs/001-build-a-travel/plan.md` - Implementation plan
- `/specs/001-build-a-travel/research.md` - Technology research
- `/specs/001-build-a-travel/data-model.md` - Database design
- `/specs/001-build-a-travel/contracts/tours-api.yaml` - OpenAPI spec
- `/specs/001-build-a-travel/quickstart.md` - Development guide

**Next Steps**: Ready for `/tasks` command to generate implementation tasks

## Code Patterns
- Use Prisma for all database operations
- Server actions for form submissions
- Zod schemas for validation (shared client/server)
- Tailwind utility classes for styling
- Error boundaries for graceful error handling
- TypeScript strict mode enabled
- ESLint + Prettier for code consistency