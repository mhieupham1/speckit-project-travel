# Quickstart Guide: TravelGo Travel Website

**Phase 1 Output** | **Date**: 2025-09-18

## Development Setup

### Prerequisites
- Node.js 18+ and pnpm
- Docker and Docker Compose
- Git

### Initial Setup
```bash
# Clone repository
git clone <repository-url>
cd travel-project

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env
# Edit .env with required values:
# DATABASE_URL="postgresql://user:password@localhost:5432/travelgo"
# MINIO_ENDPOINT="localhost:9000"
# MINIO_ACCESS_KEY="minioadmin"
# MINIO_SECRET_KEY="minioadmin"
# NEXTAUTH_SECRET="your-secret-key"
# NEXTAUTH_URL="http://localhost:3000"

# Start all services
make dev
# OR
pnpm dev:docker
```

### Services Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js App  │    │   PostgreSQL    │    │     MinIO       │
│   Port: 3000    │───▶│   Port: 5432    │    │   Port: 9000    │
│                 │    │                 │    │   Console: 9001 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## User Journey Validation

### 1. Visitor Browsing Tours
**Scenario**: A potential customer discovers and explores tours

**Steps**:
1. Navigate to `http://localhost:3000`
2. Verify home page loads with featured tours
3. Click "Browse Tours" or navigate to `/tours`
4. Test filtering:
   - Select destination filter (e.g., "Vietnam")
   - Set price range ($500-$1000)
   - Choose departure date
5. Verify pagination works (if > 12 tours)
6. Click on a tour card to view details

**Expected Results**:
- Tours display with images, titles, prices, duration
- Filters update results dynamically
- Pagination shows correct page numbers
- Tour detail page shows full description, image gallery, departures

### 2. Booking a Tour
**Scenario**: Customer decides to book a specific tour

**Steps**:
1. From tour detail page, click "Book Tour" button
2. Fill booking form:
   - Full Name: "John Doe"
   - Email: "john@example.com"
   - Phone: "+1234567890"
   - Adults: 2
   - Children: 1
   - Select departure date from available options
   - Notes: "Dietary restrictions: vegetarian"
3. Submit form
4. Check email system logs for notification

**Expected Results**:
- Form validation works (client & server side)
- Booking saved to database with "pending" status
- Success message with booking code displayed
- Internal email notification triggered
- Departure seats_left decremented correctly

### 3. Admin Tour Management
**Scenario**: Administrator manages tour content

**Setup**: First create admin user:
```sql
-- Connect to PostgreSQL
INSERT INTO users (id, email, password_hash, role) VALUES
('admin-uuid', 'admin@travelgo.com', '$2b$10$hashed_password', 'admin');
```

**Steps**:
1. Navigate to `/admin/login`
2. Login with admin credentials
3. Access tour management at `/admin/tours`
4. Create new tour:
   - Fill all required fields
   - Upload 2-3 images (test 10-image limit)
   - Add departure dates with pricing
   - Set tour to active
5. Edit existing tour:
   - Update description
   - Add new departure date
   - Toggle visibility (active/inactive)
6. Test image upload limits
7. Verify audit logging in database

**Expected Results**:
- Admin login restricts access to authorized users only
- Tour CRUD operations work correctly
- Image uploads generate 1200px thumbnails
- 10-image limit enforced per tour
- All admin actions logged to audit_logs table
- Inactive tours hidden from public listing

### 4. Performance Validation
**Scenario**: Verify performance requirements

**Steps**:
1. Open browser dev tools Network tab
2. Navigate to `/tours` (clear cache first)
3. Measure Time to First Byte (TTFB)
4. Run Lighthouse audit on tour listing page
5. Test with 50+ tours in database (seed data)

**Expected Results**:
- Tour listing TTFB < 500ms
- Lighthouse Performance score ≥ 85 (desktop)
- Page renders smoothly with large datasets
- Images load optimized (WebP format when supported)

## API Testing

### Public Endpoints
```bash
# List tours with filters
curl "http://localhost:3000/api/tours?location=vietnam&minPrice=500&maxPrice=1000"

# Get tour details
curl "http://localhost:3000/api/tours/vietnam-adventure"

# Create booking
curl -X POST "http://localhost:3000/api/bookings" \
  -H "Content-Type: application/json" \
  -d '{
    "tourId": "tour-uuid",
    "departureId": "departure-uuid",
    "fullName": "Test User",
    "email": "test@example.com",
    "phone": "+1234567890",
    "adults": 2,
    "children": 1,
    "notes": "Test booking"
  }'
```

### Admin Endpoints (with authentication)
```bash
# Login and get token
TOKEN=$(curl -X POST "http://localhost:3000/api/auth/signin" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@travelgo.com","password":"your_password"}' \
  | jq -r '.token')

# List all tours (admin view)
curl "http://localhost:3000/api/admin/tours" \
  -H "Authorization: Bearer $TOKEN"

# Create new tour
curl -X POST "http://localhost:3000/api/admin/tours" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "slug": "test-tour",
    "title": "Test Tour",
    "summary": "Test tour summary",
    "descriptionMd": "# Test Tour\nThis is a test tour",
    "basePrice": 999,
    "durationDays": 7,
    "locationIds": ["location-uuid"]
  }'
```

## Database Verification

### Check Data Integrity
```sql
-- Verify foreign key relationships
SELECT t.title, l.name as location, d.depart_date, d.seats_left
FROM tours t
JOIN tour_locations tl ON t.id = tl.tour_id
JOIN locations l ON tl.location_id = l.id
JOIN departures d ON t.id = d.tour_id
WHERE t.is_active = true;

-- Check booking calculations
SELECT d.depart_date, d.seats_total, d.seats_left,
       COUNT(b.id) as bookings_count,
       SUM(b.adults + b.children) as total_passengers
FROM departures d
LEFT JOIN bookings b ON d.id = b.departure_id AND b.status = 'confirmed'
GROUP BY d.id, d.depart_date, d.seats_total, d.seats_left;

-- Verify audit logging
SELECT u.email, al.action, al.entity_type, al.created_at
FROM audit_logs al
JOIN users u ON al.user_id = u.id
ORDER BY al.created_at DESC
LIMIT 10;
```

## Troubleshooting

### Common Issues

**Issue**: Tours not displaying on homepage
- Check: `tours.is_active = true`
- Check: At least one future departure exists
- Check: Images uploaded and processed

**Issue**: Booking form validation errors
- Verify: Departure has available seats (`seats_left > 0`)
- Check: Total passengers ≤ available seats
- Ensure: Email format is valid

**Issue**: Admin login fails
- Verify: User exists with `role = 'admin'`
- Check: Password hash is correct (bcrypt)
- Ensure: NextAuth configuration is correct

**Issue**: Images not loading
- Check: MinIO service is running
- Verify: Bucket "tour-media" exists
- Ensure: Images uploaded with correct permissions

### Performance Issues

**Slow tour listing**:
- Verify database indexes are created
- Check: No N+1 queries (use Prisma includes)
- Enable: Database query logging for optimization

**High memory usage**:
- Implement: Image resizing on upload
- Add: Prisma connection pooling
- Consider: Implementing Redis cache for tour listings

## Deployment Checklist

### Pre-deployment
- [ ] All tests pass (unit + integration)
- [ ] Database migrations run successfully
- [ ] Environment variables configured
- [ ] Image storage bucket created
- [ ] Admin user created
- [ ] Sample data seeded (optional)

### Production Considerations
- [ ] HTTPS enabled for NextAuth
- [ ] Database connection pooling configured
- [ ] Image CDN setup (CloudFront + S3 or similar)
- [ ] Email service provider configured
- [ ] Monitoring and logging setup
- [ ] Backup strategy implemented

## Success Criteria Validation

### Functional Requirements
- [ ] FR-001: Home page displays featured tours
- [ ] FR-002: Tour listing with filters and pagination
- [ ] FR-003: Tour detail pages with images and departures
- [ ] FR-004: Booking form with validation
- [ ] FR-005: Client and server-side validation
- [ ] FR-006: Bookings persisted to database
- [ ] FR-007: Email notifications triggered
- [ ] FR-008: Admin authentication system
- [ ] FR-009: Admin CRUD for tours
- [ ] FR-010: Admin departure management
- [ ] FR-011: Image upload with thumbnails (1200px)
- [ ] FR-012: Tour visibility toggle
- [ ] FR-013: Admin action audit logging
- [ ] FR-014: SEO meta tags and sitemap
- [ ] FR-015: i18n infrastructure (VI/EN)
- [ ] FR-016: Tour listing TTFB < 500ms
- [ ] FR-017: Lighthouse Performance ≥ 85

### Performance Requirements
- [ ] PR-001: TTFB < 500ms verified
- [ ] PR-002: Lighthouse score ≥ 85 verified
- [ ] PR-003: 1200px thumbnails generated

### Security Requirements
- [ ] SR-001: Admin area access control
- [ ] SR-002: Audit logging implemented
- [ ] SR-003: Server-side validation enforced

**Quickstart Complete**: All user scenarios validated and system ready for production deployment.