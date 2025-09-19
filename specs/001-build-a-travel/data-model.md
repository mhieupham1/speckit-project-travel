# Data Model: TravelGo Travel Website

**Phase 1 Output** | **Date**: 2025-09-18

## Entity Definitions

### User
Represents system administrators who can manage tours and departures.
```
- id: UUID (Primary Key)
- email: String (Unique, Required, Valid email format)
- password_hash: String (Required, bcrypt hashed)
- role: Enum (admin) (Required, Default: admin)
- created_at: DateTime (Auto-generated)
- updated_at: DateTime (Auto-updated)
```
**Validation Rules**:
- Email must be unique and valid format
- Password must be at least 8 characters (before hashing)
- Role is fixed to 'admin' for MVP scope

### Location
Represents geographical destinations for tours.
```
- id: UUID (Primary Key)
- name: String (Required, e.g., "Hanoi")
- country: String (Required, e.g., "Vietnam")
- slug: String (Unique, Required, URL-safe)
- created_at: DateTime (Auto-generated)
```
**Validation Rules**:
- Name must be 1-100 characters
- Country must be valid country name
- Slug must be URL-safe and unique

### Tour
Represents travel packages available for booking.
```
- id: UUID (Primary Key)
- slug: String (Unique, Required, URL-safe)
- title: String (Required, 1-200 characters)
- summary: String (Required, 1-500 characters)
- description_md: Text (Required, Markdown format)
- base_price: Decimal (Required, > 0)
- currency: String (Required, Default: "USD")
- duration_days: Integer (Required, > 0)
- is_active: Boolean (Required, Default: true)
- created_at: DateTime (Auto-generated)
- updated_at: DateTime (Auto-updated)
```
**Validation Rules**:
- Slug must be URL-safe and unique
- Title must be 1-200 characters
- Summary must be 1-500 characters
- Base price must be positive decimal
- Duration must be positive integer
- Description supports Markdown formatting

### TourLocation (Join Table)
Many-to-many relationship between Tours and Locations.
```
- tour_id: UUID (Foreign Key → Tour.id)
- location_id: UUID (Foreign Key → Location.id)
- Primary Key: (tour_id, location_id)
```
**Validation Rules**:
- Both foreign keys must exist
- Unique combination of tour_id and location_id

### Departure
Represents specific travel dates and pricing for tours.
```
- id: UUID (Primary Key)
- tour_id: UUID (Foreign Key → Tour.id, Required)
- depart_date: Date (Required, Future date)
- seats_total: Integer (Required, > 0)
- seats_left: Integer (Required, >= 0, <= seats_total)
- price_override: Decimal (Optional, > 0)
- created_at: DateTime (Auto-generated)
- updated_at: DateTime (Auto-updated)
```
**Validation Rules**:
- Departure date must be in the future
- Seats total must be positive
- Seats left must be non-negative and not exceed total
- Price override, if provided, must be positive
- Unique combination of tour_id and depart_date

### Image
Represents photos associated with tours.
```
- id: UUID (Primary Key)
- tour_id: UUID (Foreign Key → Tour.id, Required)
- url: String (Required, Valid URL)
- alt: String (Required, 1-200 characters)
- width: Integer (Required, > 0)
- height: Integer (Required, > 0)
- order_index: Integer (Required, >= 0)
- created_at: DateTime (Auto-generated)
```
**Validation Rules**:
- URL must be valid and accessible
- Alt text required for accessibility
- Dimensions must be positive integers
- Order index must be non-negative
- Maximum 10 images per tour
- Unique order_index per tour

### Booking
Represents customer requests to book tours.
```
- id: UUID (Primary Key)
- tour_id: UUID (Foreign Key → Tour.id, Required)
- departure_id: UUID (Foreign Key → Departure.id, Required)
- full_name: String (Required, 1-100 characters)
- email: String (Required, Valid email format)
- phone: String (Required, Valid phone format)
- adults: Integer (Required, > 0)
- children: Integer (Required, >= 0)
- notes: Text (Optional)
- status: Enum (pending, confirmed, cancelled) (Required, Default: pending)
- created_at: DateTime (Auto-generated)
- updated_at: DateTime (Auto-updated)
```
**Validation Rules**:
- Full name must be 1-100 characters
- Email must be valid format
- Phone must be valid international format
- Adults must be at least 1
- Children must be non-negative
- Total passengers (adults + children) must not exceed available seats
- Status transitions: pending → confirmed/cancelled only

### AuditLog
Represents admin actions for audit trail.
```
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key → User.id, Required)
- action: String (Required, e.g., "CREATE_TOUR", "UPDATE_DEPARTURE")
- entity_type: String (Required, e.g., "Tour", "Departure")
- entity_id: UUID (Required)
- old_values: JSON (Optional, Previous state)
- new_values: JSON (Optional, New state)
- created_at: DateTime (Auto-generated)
```
**Validation Rules**:
- Action must be valid action constant
- Entity type must be valid entity name
- Entity ID must exist in referenced table
- JSON values must be valid JSON format

## Relationships

### One-to-Many
- Tour → Departures (1 tour has many departure dates)
- Tour → Images (1 tour has many images, max 10)
- Tour → Bookings (1 tour has many bookings)
- Departure → Bookings (1 departure has many bookings)
- User → AuditLogs (1 user creates many audit logs)

### Many-to-Many
- Tour ↔ Location (via TourLocation join table)

## State Transitions

### Booking Status
```
pending → confirmed (Admin approval)
pending → cancelled (Admin rejection or customer cancellation)
confirmed → cancelled (Exceptional cases only)
```

### Tour Visibility
```
is_active: true (Published, visible to customers)
is_active: false (Draft/Unpublished, admin-only visible)
```

## Business Rules

### Seat Management
- When booking is created: `departure.seats_left -= (booking.adults + booking.children)`
- When booking is cancelled: `departure.seats_left += (booking.adults + booking.children)`
- Prevent overbooking: Total confirmed bookings cannot exceed `departure.seats_total`

### Image Management
- Maximum 10 images per tour
- Automatic thumbnail generation at 1200px width
- Order index determines display sequence
- Cascade delete when tour is deleted

### Price Calculation
- Use `departure.price_override` if set, otherwise use `tour.base_price`
- Price is per person (multiply by adults + children for total)
- Currency conversion not implemented in MVP

### Data Retention
- Soft delete for tours with existing bookings
- Hard delete allowed for tours without bookings
- Audit logs retained indefinitely for compliance
- Images cleaned up when tours are hard deleted

## Database Constraints

### Foreign Key Constraints
```sql
tour_locations.tour_id → tours.id (CASCADE DELETE)
tour_locations.location_id → locations.id (RESTRICT DELETE)
departures.tour_id → tours.id (CASCADE DELETE)
images.tour_id → tours.id (CASCADE DELETE)
bookings.tour_id → tours.id (RESTRICT DELETE)
bookings.departure_id → departures.id (RESTRICT DELETE)
audit_logs.user_id → users.id (RESTRICT DELETE)
```

### Unique Constraints
```sql
users.email (UNIQUE)
locations.slug (UNIQUE)
tours.slug (UNIQUE)
(tour_locations.tour_id, tour_locations.location_id) (UNIQUE)
(departures.tour_id, departures.depart_date) (UNIQUE)
(images.tour_id, images.order_index) (UNIQUE)
```

### Check Constraints
```sql
tours.base_price > 0
tours.duration_days > 0
departures.seats_total > 0
departures.seats_left >= 0
departures.seats_left <= departures.seats_total
departures.price_override IS NULL OR departures.price_override > 0
bookings.adults > 0
bookings.children >= 0
images.width > 0
images.height > 0
images.order_index >= 0
```

## Indexes for Performance

### Primary Indexes (Auto-created)
- All primary keys have clustered indexes

### Secondary Indexes
```sql
CREATE INDEX idx_tours_slug ON tours(slug);
CREATE INDEX idx_tours_is_active ON tours(is_active);
CREATE INDEX idx_locations_slug ON locations(slug);
CREATE INDEX idx_departures_tour_date ON departures(tour_id, depart_date);
CREATE INDEX idx_departures_date ON departures(depart_date);
CREATE INDEX idx_bookings_tour ON bookings(tour_id);
CREATE INDEX idx_bookings_departure ON bookings(departure_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_images_tour_order ON images(tour_id, order_index);
CREATE INDEX idx_audit_logs_user_date ON audit_logs(user_id, created_at);
```

## Migration Strategy

### Phase 1: Core Tables
1. Create users, locations, tours tables
2. Create tour_locations join table
3. Add initial admin user via seed

### Phase 2: Booking System
1. Create departures table
2. Create bookings table
3. Add foreign key constraints

### Phase 3: Media and Audit
1. Create images table
2. Create audit_logs table
3. Add all indexes

### Seed Data
- Create default admin user (email: admin@travelgo.com)
- Create sample locations (Vietnam, Thailand, Cambodia)
- Create sample tours with departures for testing
- Upload sample images to MinIO bucket