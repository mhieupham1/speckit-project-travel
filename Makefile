.PHONY: help dev dev-local setup clean build test lint format db-up db-down db-reset

# Default target
help:
	@echo "TravelGo Development Commands"
	@echo "============================"
	@echo ""
	@echo "Setup Commands:"
	@echo "  setup           Install dependencies and setup environment"
	@echo "  dev             Start all services with Docker Compose"
	@echo "  dev-local       Start Next.js locally (requires external DB)"
	@echo ""
	@echo "Database Commands:"
	@echo "  db-up           Start database and MinIO services only"
	@echo "  db-down         Stop database services"
	@echo "  db-reset        Reset database and run migrations"
	@echo "  db-migrate      Run Prisma migrations"
	@echo "  db-seed         Seed database with sample data"
	@echo ""
	@echo "Development Commands:"
	@echo "  build           Build Next.js application"
	@echo "  test            Run all tests"
	@echo "  lint            Run ESLint checks"
	@echo "  format          Format code with Prettier"
	@echo "  clean           Clean build artifacts and containers"

# Setup and development
setup:
	@echo "Installing dependencies..."
	pnpm install
	@echo "Setting up environment..."
	cp .env.example .env || true
	@echo "Setup complete! Edit .env with your configuration."

dev:
	@echo "Starting all services with Docker Compose..."
	docker-compose up -d db minio
	@echo "Waiting for services to be ready..."
	sleep 5
	@echo "Running database migrations..."
	pnpm db:migrate
	@echo "Seeding database..."
	pnpm db:seed
	@echo "Starting Next.js development server..."
	pnpm dev

dev-local:
	@echo "Starting Next.js development server locally..."
	pnpm dev

# Database management
db-up:
	@echo "Starting database and MinIO services..."
	docker-compose up -d db minio

db-down:
	@echo "Stopping database services..."
	docker-compose down

db-reset:
	@echo "Resetting database..."
	docker-compose down -v
	docker-compose up -d db minio
	sleep 5
	pnpm db:migrate
	pnpm db:seed

db-migrate:
	@echo "Running database migrations..."
	pnpm db:migrate

db-seed:
	@echo "Seeding database with sample data..."
	pnpm db:seed

# Development tasks
build:
	@echo "Building Next.js application..."
	pnpm build

test:
	@echo "Running tests..."
	pnpm test

lint:
	@echo "Running ESLint..."
	pnpm lint

format:
	@echo "Formatting code with Prettier..."
	pnpm format

clean:
	@echo "Cleaning build artifacts..."
	rm -rf .next
	rm -rf node_modules/.cache
	@echo "Cleaning Docker containers..."
	docker-compose down -v
	docker system prune -f