# TravelGo - Travel Website

A comprehensive travel website for browsing and booking tours, built with Next.js 14, PostgreSQL, and MinIO.

## 🚀 Quick Start

Get your development environment running with one command:

```bash
make dev
```

This will:
- Start PostgreSQL and MinIO services
- Run database migrations
- Seed the database with sample data
- Start the Next.js development server

Visit [http://localhost:3000](http://localhost:3000) to see the application.

## 📋 Prerequisites

- Node.js 18+ and pnpm
- Docker and Docker Compose
- Git

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd travel-project
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration if needed
   ```

4. **Start development environment**
   ```bash
   make dev
   ```

## 🏗️ Project Structure

```
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (admin)/           # Admin area (route group)
│   │   ├── api/               # API route handlers
│   │   └── [locale]/          # i18n routes
│   ├── components/            # React components
│   └── lib/                   # Utilities and configurations
├── prisma/                    # Database schema and migrations
├── public/                    # Static assets
├── specs/001-build-a-travel/  # Feature specifications
└── docker-compose.yml         # Development services
```

## 🔧 Available Commands

### Development
```bash
make dev          # Start all services
make dev-local    # Start Next.js only (external DB required)
make setup        # Install dependencies and setup environment
```

### Database
```bash
make db-up        # Start database services only
make db-down      # Stop database services
make db-reset     # Reset database and run migrations
make db-migrate   # Run Prisma migrations
make db-seed      # Seed database with sample data
```

### Code Quality
```bash
make build        # Build Next.js application
make test         # Run all tests
make lint         # Run ESLint checks
make format       # Format code with Prettier
make clean        # Clean build artifacts and containers
```

### npm/pnpm Scripts
```bash
pnpm dev          # Start Next.js development server
pnpm build        # Build for production
pnpm start        # Start production server
pnpm lint         # ESLint check
pnpm lint:fix     # ESLint fix
pnpm type-check   # TypeScript check
pnpm format       # Format with Prettier
pnpm db:generate  # Generate Prisma client
pnpm db:migrate   # Run database migrations
pnpm db:seed      # Seed database
pnpm test         # Run Jest tests
pnpm test:e2e     # Run Playwright E2E tests
```

## 🗄️ Database Schema

### Key Entities
- **User**: Admin authentication (email, password_hash, role)
- **Tour**: Travel packages (title, description, price, duration)
- **Location**: Destinations (name, country, slug)
- **Departure**: Tour dates (depart_date, seats_total, seats_left)
- **Image**: Tour photos (url, alt, max 10 per tour)
- **Booking**: Customer requests (full_name, email, phone, adults, children)
- **AuditLog**: Admin action tracking

## 🔗 API Endpoints

### Public Endpoints
- `GET /api/tours` - List tours with filtering/pagination
- `GET /api/tours/[slug]` - Tour details
- `POST /api/bookings` - Create booking

### Admin Endpoints (Authentication Required)
- `GET/POST /api/admin/tours` - Tour CRUD
- `GET/PUT/DELETE /api/admin/tours/[id]` - Tour management
- `GET/POST /api/admin/tours/[tourId]/departures` - Departure management
- `PUT/DELETE /api/admin/departures/[id]` - Departure updates
- `POST /api/admin/upload` - Image upload to MinIO

## 🔐 Environment Variables

Required environment variables (see `.env.example`):

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/travelgo"
MINIO_ENDPOINT="localhost:9000"
MINIO_ACCESS_KEY="minioadmin"
MINIO_SECRET_KEY="minioadmin"
NEXTAUTH_SECRET="your-super-secret-nextauth-key"
NEXTAUTH_URL="http://localhost:3000"
```

## 🐳 Docker Services

The development environment includes:

- **web**: Next.js application (port 3000)
- **db**: PostgreSQL 16 database (port 5432)
- **minio**: MinIO object storage (port 9000)
- **minio-console**: MinIO admin console (port 9001)

## 🧪 Testing

### Unit Tests
```bash
pnpm test
```

### E2E Tests
```bash
pnpm test:e2e
```

### Manual Testing
1. **Tour Browsing**: Visit `/tours` to browse available tours
2. **Admin Login**: Visit `/admin/login` (use seeded admin account)
3. **Booking Flow**: Select a tour and try the booking process

## 📊 Performance Requirements

- Tour listing TTFB < 500ms
- Desktop Lighthouse Performance score ≥ 85
- Image thumbnails generated at 1200px width
- Maximum 10 images per tour

## 🔒 Security Features

- Admin area access control with NextAuth
- All admin actions logged for audit trail
- Client AND server-side validation
- Rate limiting on booking endpoints
- CSRF protection

## 🌍 Internationalization

The project includes i18n infrastructure for Vietnamese/English with next-intl.

## 🚀 Deployment

### Production Build
```bash
pnpm build
```

### Docker Production
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📝 Development Workflow

1. **Feature Development**: Follow TDD approach with tests first
2. **Code Style**: ESLint and Prettier enforce consistent formatting
3. **Git Hooks**: Husky runs lint-staged on commit
4. **Database Changes**: Use Prisma migrations for schema updates

## 🐛 Troubleshooting

### Common Issues

**Tours not displaying on homepage**
- Check: `tours.is_active = true`
- Verify: At least one future departure exists

**Database connection issues**
- Ensure: Docker services are running (`make db-up`)
- Check: DATABASE_URL in .env matches Docker setup

**Image upload not working**
- Verify: MinIO service is running
- Check: Bucket "tour-media" exists

### Performance Issues

**Slow tour listing**
- Verify: Database indexes are created
- Check: No N+1 queries in Prisma includes

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [NextAuth.js Documentation](https://next-auth.js.org/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Write tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.