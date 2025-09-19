-- Initialize TravelGo database
-- This script creates the initial database and user if needed

\c travelgo;

-- Create extensions that might be needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Set timezone
SET timezone = 'UTC';