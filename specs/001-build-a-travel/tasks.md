# Tasks: TravelGo Travel Website

**Input**: Design documents from `/specs/001-build-a-travel/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → contract test task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → Tests: contract tests, integration tests
   → Core: models, services, CLI commands
   → Integration: DB, middleware, logging
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have tests?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
- **Next.js App Router**: `src/app/`, `src/components/`, `src/lib/`
- Tests in project root: `__tests__/`, `tests/`
- Prisma schema: `prisma/schema.prisma`

## Phase 3.1: Bootstrap & Infrastructure ✅ COMPLETED
- [x] T001 Initialize Next.js 14 project with TypeScript, Tailwind CSS, ESLint, Prettier configuration at repository root
- [x] T002 Configure Husky pre-commit hooks with lint-staged in .husky/pre-commit
- [x] T003 Add Prisma ORM setup and initialize prisma/schema.prisma with User, Tour, Location, TourLocation, Departure, Image, Booking, AuditLog models
- [x] T004 Create initial Prisma migration for all models in prisma/migrations/
- [x] T005 Create docker-compose.yml with services: web (Next.js), db (postgres:16), minio, minio-console with proper volumes and ports
- [x] T006 Add Makefile with dev target and pnpm scripts for Docker development environment in package.json
- [x] T007 Create comprehensive README.md with one-command startup instructions and development setup

## Phase 3.2: Tests First (TDD) ✅ COMPLETED
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**
- [x] T008 [P] Contract test GET /api/tours with filtering in __tests__/api/tours.test.ts
- [x] T009 [P] Contract test GET /api/tours/[slug] in __tests__/api/tours-detail.test.ts
- [x] T010 [P] Contract test POST /api/bookings in __tests__/api/bookings.test.ts
- [x] T011 [P] Contract test GET /api/admin/tours in __tests__/api/admin/tours.test.ts
- [x] T012 [P] Contract test POST /api/admin/tours in __tests__/api/admin/tours-create.test.ts
- [x] T013 [P] Contract test POST /api/admin/upload in __tests__/api/admin/upload.test.ts
- [x] T014 [P] Integration test tour browsing flow in __tests__/integration/tour-browsing.test.ts
- [x] T015 [P] Integration test booking submission flow in __tests__/integration/booking-flow.test.ts
- [x] T016 [P] Integration test admin tour management flow in __tests__/integration/admin-tour-management.test.ts

## Phase 3.3: Core Data & Infrastructure ✅ COMPLETED
- [x] T017 [P] Implement Prisma models and relations in prisma/schema.prisma with proper indexes and constraints
- [x] T018 [P] Create database seed script with sample tours, locations, departures in prisma/seed.ts
- [x] T019 [P] Set up MinIO SDK integration and bucket creation in src/lib/minio.ts
- [x] T020 [P] Configure NextAuth with credentials provider in src/lib/auth.ts
- [x] T021 [P] Create Zod validation schemas for all entities in src/lib/validations.ts
- [x] T022 [P] Set up Pino logging configuration in src/lib/logger.ts

## Phase 3.4: API Implementation ✅ COMPLETED
- [x] T023 Implement GET /api/tours route handler with search, location, price, date filters and pagination in src/app/api/tours/route.ts
- [x] T024 Implement GET /api/tours/[slug] route handler returning tour details with images and departures in src/app/api/tours/[slug]/route.ts
- [x] T025 Implement POST /api/bookings route handler with Zod validation and database persistence in src/app/api/bookings/route.ts
- [x] T026 Implement GET /api/admin/tours route handler with authentication check in src/app/api/admin/tours/route.ts
- [x] T027 Implement POST /api/admin/tours route handler for tour creation in src/app/api/admin/tours/route.ts
- [x] T028 Implement PUT /api/admin/tours/[id] route handler for tour updates in src/app/api/admin/tours/[id]/route.ts
- [x] T029 Implement DELETE /api/admin/tours/[id] route handler with booking check in src/app/api/admin/tours/[id]/route.ts
- [x] T030 Implement departure CRUD endpoints in src/app/api/admin/tours/[tourId]/departures/route.ts
- [x] T031 Implement PUT/DELETE /api/admin/departures/[id] in src/app/api/admin/departures/[id]/route.ts
- [x] T032 Implement POST /api/admin/upload route handler with MinIO integration and thumbnail generation in src/app/api/admin/upload/route.ts

## Phase 3.5: Frontend Pages & Components ✅ COMPLETED
- [x] T033 [P] Create layout component with navigation in src/components/layout/Layout.tsx
- [x] T034 [P] Create tour card component for listings in src/components/tours/TourCard.tsx
- [x] T035 [P] Create tour filters component in src/components/tours/TourFilters.tsx
- [x] T036 [P] Create pagination component in src/components/ui/Pagination.tsx
- [x] T037 [P] Create image gallery component in src/components/tours/ImageGallery.tsx
- [x] T038 [P] Create booking form modal component in src/components/booking/BookingForm.tsx
- [x] T039 [P] Create admin layout with authentication check in src/components/admin/AdminLayout.tsx
- [x] T040 [P] Create admin tour form component in src/components/admin/TourForm.tsx
- [x] T041 [P] Create image upload component with drag-and-drop in src/components/admin/ImageUpload.tsx
- [x] T042 Create home page in src/app/page.tsx with featured tours
- [x] T043 Create tour listing page with SSR and filters in src/app/tours/page.tsx
- [x] T044 Create tour detail page with ISR in src/app/tours/[slug]/page.tsx
- [x] T045 Create admin login page in src/app/admin/login/page.tsx
- [x] T046 Create admin tours management page in src/app/admin/tours/page.tsx
- [x] T047 Create admin tour creation/edit page in src/app/admin/tours/[id]/page.tsx
- [x] T048 Create admin bookings list page in src/app/admin/bookings/page.tsx

## Phase 3.6: Integration & Middleware ✅ COMPLETED
- [x] T049 Implement admin authentication middleware in src/middleware.ts for /admin routes
- [x] T050 Add rate limiting middleware for POST /api/bookings in src/lib/rate-limit.ts
- [x] T051 Implement audit logging service for admin actions in src/lib/audit.ts
- [x] T052 Create email notification service (stubbed) in src/lib/email.ts
- [x] T053 Add error handling and logging throughout API routes
- [x] T054 Implement image thumbnail generation service in src/lib/image-processing.ts

## Phase 3.7: SEO & Internationalization ✅ COMPLETED
- [x] T055 [P] Generate dynamic metadata for tour pages in src/app/tours/[slug]/page.tsx
- [x] T056 [P] Create sitemap.xml generation in src/app/sitemap.ts
- [x] T057 [P] Create robots.txt in src/app/robots.ts
- [x] T058 [P] Set up i18n infrastructure for VI/EN with next-intl in src/lib/i18n.ts
- [x] T059 [P] Create translation files for Vietnamese and English in messages/

## Phase 3.8: Testing & Quality
- [ ] T060 [P] Create Playwright smoke test for tour browsing and booking flow in tests/e2e/tour-booking.spec.ts
- [ ] T061 [P] Add unit tests for validation schemas in __tests__/unit/validations.test.ts
- [ ] T062 [P] Add unit tests for utility functions in __tests__/unit/utils.test.ts
- [ ] T063 [P] Performance testing for tour listing TTFB < 500ms
- [ ] T064 [P] Lighthouse audit to achieve Performance ≥ 85 score
- [ ] T065 Verify all functional requirements from quickstart.md scenarios

## Dependencies
```
Bootstrap (T001-T007) → Tests (T008-T016) → Core (T017-T022) → API (T023-T032) → Frontend (T033-T048) → Integration (T049-T054) → SEO/i18n (T055-T059) → Quality (T060-T065)

Critical Dependencies:
- T003,T004 (Prisma setup) before T017,T018 (models/seed)
- T019 (MinIO) before T032 (upload API)
- T020 (NextAuth) before T049 (admin middleware)
- T021 (Zod schemas) before T025,T027 (API validation)
- All test tasks (T008-T016) before implementation (T023-T032)
- T033-T041 (components) before T042-T048 (pages)
```

## Parallel Execution Examples

### Phase 3.2 - Write All Tests First
```bash
# Launch all contract tests in parallel:
Task: "Contract test GET /api/tours with filtering in __tests__/api/tours.test.ts"
Task: "Contract test GET /api/tours/[slug] in __tests__/api/tours-detail.test.ts"
Task: "Contract test POST /api/bookings in __tests__/api/bookings.test.ts"
Task: "Contract test GET /api/admin/tours in __tests__/api/admin/tours.test.ts"
Task: "Contract test POST /api/admin/tours in __tests__/api/admin/tours-create.test.ts"
Task: "Contract test POST /api/admin/upload in __tests__/api/admin/upload.test.ts"
```

### Phase 3.3 - Core Infrastructure
```bash
# Launch infrastructure setup in parallel:
Task: "Implement Prisma models and relations in prisma/schema.prisma"
Task: "Create database seed script with sample tours in prisma/seed.ts"
Task: "Set up MinIO SDK integration in src/lib/minio.ts"
Task: "Configure NextAuth with credentials provider in src/lib/auth.ts"
Task: "Create Zod validation schemas in src/lib/validations.ts"
Task: "Set up Pino logging configuration in src/lib/logger.ts"
```

### Phase 3.5 - Frontend Components
```bash
# Launch component development in parallel:
Task: "Create layout component with navigation in src/components/layout/Layout.tsx"
Task: "Create tour card component in src/components/tours/TourCard.tsx"
Task: "Create tour filters component in src/components/tours/TourFilters.tsx"
Task: "Create pagination component in src/components/ui/Pagination.tsx"
Task: "Create image gallery component in src/components/tours/ImageGallery.tsx"
Task: "Create booking form modal in src/components/booking/BookingForm.tsx"
```

## Notes
- [P] tasks = different files, no dependencies between them
- Verify all tests fail before implementing features (TDD)
- Each API endpoint has corresponding contract test
- All entities from data-model.md have Prisma model implementation
- Performance requirements tested in T063-T064
- User scenarios from quickstart.md validated in T065

## Task Generation Rules Applied
1. **From Contracts**: Each endpoint in tours-api.yaml → contract test + implementation
2. **From Data Model**: Each entity → Prisma model task
3. **From User Stories**: Browsing, booking, admin flows → integration tests
4. **Ordering**: Setup → Tests → Models → APIs → Frontend → Integration → Quality
5. **Parallel Marking**: Different files marked [P], same files sequential

## Validation Checklist
- [x] All contract endpoints have corresponding tests (T008-T013)
- [x] All entities have Prisma model tasks (T017)
- [x] All tests come before implementation (T008-T016 before T023-T032)
- [x] Parallel tasks are truly independent (different files)
- [x] Each task specifies exact file path
- [x] No [P] task modifies same file as another [P] task
- [x] Performance requirements covered (T063-T064)
- [x] Security requirements covered (T049-T051)
- [x] All functional requirements testable (T065)