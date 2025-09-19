/**
 * Contract Test: POST /api/admin/tours
 *
 * This test validates the admin tour creation API endpoint contract
 * according to the OpenAPI specification in contracts/tours-api.yaml
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4
 */

describe('POST /api/admin/tours - Contract Test', () => {
  const baseUrl = 'http://localhost:3000'
  const endpoint = `${baseUrl}/api/admin/tours`

  // Mock admin authentication token
  const adminToken = 'mock-admin-jwt-token'
  const userToken = 'mock-user-jwt-token'

  const validTourData = {
    slug: 'new-adventure-tour',
    title: 'New Adventure Tour',
    summary: 'An exciting new adventure tour through beautiful landscapes and rich cultural experiences.',
    descriptionMd: `# New Adventure Tour

## Overview
Experience breathtaking adventures on this comprehensive tour.

## Highlights
- Mountain trekking
- Cultural immersion
- Local cuisine
- Photography opportunities

## Inclusions
- Accommodation
- All meals
- Professional guide
- Transportation`,
    basePrice: 1299.99,
    currency: 'USD',
    durationDays: 10,
    isActive: true,
    locationIds: ['location-uuid-1', 'location-uuid-2']
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Authentication and Authorization', () => {
    it('should return 401 for missing authorization header', async () => {
      // This test will fail until API is implemented
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validTourData),
      })

      expect(response.status).toBe(401)
      expect(response.headers.get('content-type')).toContain('application/json')

      const error = await response.json()
      expect(error).toHaveProperty('error')
      expect(error).toHaveProperty('message')
    })

    it('should return 403 for non-admin user', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`,
        },
        body: JSON.stringify(validTourData),
      })

      expect(response.status).toBe(403)
    })
  })

  describe('Successful Tour Creation', () => {
    it('should create tour with valid data and return complete tour object', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(validTourData),
      })

      expect(response.status).toBe(201)
      expect(response.headers.get('content-type')).toContain('application/json')

      const tour = await response.json()

      // Validate response structure matches TourAdmin schema
      expect(tour).toHaveProperty('id')
      expect(tour).toHaveProperty('slug')
      expect(tour).toHaveProperty('title')
      expect(tour).toHaveProperty('summary')
      expect(tour).toHaveProperty('descriptionMd')
      expect(tour).toHaveProperty('basePrice')
      expect(tour).toHaveProperty('currency')
      expect(tour).toHaveProperty('durationDays')
      expect(tour).toHaveProperty('isActive')
      expect(tour).toHaveProperty('createdAt')
      expect(tour).toHaveProperty('updatedAt')
      expect(tour).toHaveProperty('images')
      expect(tour).toHaveProperty('locations')
      expect(tour).toHaveProperty('departures')

      // Validate input data was saved correctly
      expect(tour.slug).toBe(validTourData.slug)
      expect(tour.title).toBe(validTourData.title)
      expect(tour.summary).toBe(validTourData.summary)
      expect(tour.descriptionMd).toBe(validTourData.descriptionMd)
      expect(tour.basePrice).toBe(validTourData.basePrice)
      expect(tour.currency).toBe(validTourData.currency)
      expect(tour.durationDays).toBe(validTourData.durationDays)
      expect(tour.isActive).toBe(validTourData.isActive)

      // Validate generated fields
      expect(typeof tour.id).toBe('string')
      expect(tour.id).toMatch(/^[a-z0-9]+$/)
      expect(typeof tour.createdAt).toBe('string')
      expect(typeof tour.updatedAt).toBe('string')

      // Validate timestamps are recent
      const now = new Date()
      const createdAt = new Date(tour.createdAt)
      expect(createdAt).toBeInstanceOf(Date)
      expect(now.getTime() - createdAt.getTime()).toBeLessThan(5000) // Within 5 seconds

      // Validate arrays are initialized
      expect(Array.isArray(tour.images)).toBe(true)
      expect(Array.isArray(tour.locations)).toBe(true)
      expect(Array.isArray(tour.departures)).toBe(true)

      // New tour should have no images or departures initially
      expect(tour.images).toHaveLength(0)
      expect(tour.departures).toHaveLength(0)

      // Should have the specified locations
      expect(tour.locations.length).toBe(validTourData.locationIds.length)
    })

    it('should create tour with minimal required data', async () => {
      const minimalData = {
        slug: 'minimal-tour',
        title: 'Minimal Tour',
        summary: 'A minimal tour description.',
        descriptionMd: '# Minimal Tour\n\nBasic description.',
        basePrice: 99.99,
        durationDays: 1,
        locationIds: ['location-uuid-1']
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(minimalData),
      })

      expect(response.status).toBe(201)

      const tour = await response.json()

      // Should use default values for optional fields
      expect(tour.currency).toBe('USD')
      expect(tour.isActive).toBe(true)
    })

    it('should handle markdown description correctly', async () => {
      const markdownDescription = `# Tour Title

## Section 1
This is **bold** and *italic* text.

### Subsection
- List item 1
- List item 2

[Link](https://example.com)

\`\`\`
code block
\`\`\``

      const data = {
        ...validTourData,
        descriptionMd: markdownDescription
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(201)

      const tour = await response.json()
      expect(tour.descriptionMd).toBe(markdownDescription)
    })

    it('should create tour associations with multiple locations', async () => {
      const multiLocationData = {
        ...validTourData,
        locationIds: ['location-1', 'location-2', 'location-3']
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(multiLocationData),
      })

      expect(response.status).toBe(201)

      const tour = await response.json()
      expect(tour.locations.length).toBe(3)
    })
  })

  describe('Validation Errors (400 Bad Request)', () => {
    it('should return 400 for missing required fields', async () => {
      const requiredFields = ['slug', 'title', 'summary', 'descriptionMd', 'basePrice', 'durationDays', 'locationIds']

      for (const field of requiredFields) {
        const invalidData = { ...validTourData }
        delete invalidData[field as keyof typeof invalidData]

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(invalidData),
        })

        expect(response.status).toBe(400)

        const error = await response.json()
        expect(error).toHaveProperty('error')
        expect(error).toHaveProperty('issues')
        expect(Array.isArray(error.issues)).toBe(true)

        // Should contain validation error for the missing field
        const fieldError = error.issues.find((issue: any) => issue.field === field)
        expect(fieldError).toBeTruthy()
      }
    })

    it('should return 400 for duplicate slug', async () => {
      // First create a tour
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(validTourData),
      })

      // Try to create another tour with the same slug
      const duplicateData = {
        ...validTourData,
        title: 'Different Title'
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(duplicateData),
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.message).toContain('slug')
      expect(error.message.toLowerCase()).toContain('already exists')
    })

    it('should return 400 for invalid slug format', async () => {
      const invalidSlugs = [
        'Invalid Slug',    // Contains spaces
        'invalid@slug',    // Contains special chars
        'INVALIDSLUG',     // Contains uppercase
        'invalid_slug!',   // Contains underscore and special char
        '',                // Empty string
        'a',               // Too short
        'a'.repeat(201)    // Too long
      ]

      for (const slug of invalidSlugs) {
        const data = { ...validTourData, slug }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid title length', async () => {
      const invalidTitles = [
        '',                // Empty
        'a'.repeat(201)    // Too long (max 200)
      ]

      for (const title of invalidTitles) {
        const data = { ...validTourData, title }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid summary length', async () => {
      const invalidSummaries = [
        '',                // Empty
        'a'.repeat(501)    // Too long (max 500)
      ]

      for (const summary of invalidSummaries) {
        const data = { ...validTourData, summary }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid basePrice', async () => {
      const invalidPrices = [
        0,          // Zero
        -1,         // Negative
        'invalid',  // Not a number
        null,       // Null
      ]

      for (const basePrice of invalidPrices) {
        const data = { ...validTourData, basePrice }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid durationDays', async () => {
      const invalidDurations = [
        0,          // Zero
        -1,         // Negative
        'invalid',  // Not a number
        1.5,        // Decimal
      ]

      for (const durationDays of invalidDurations) {
        const data = { ...validTourData, durationDays }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for empty locationIds array', async () => {
      const data = { ...validTourData, locationIds: [] }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for invalid locationIds format', async () => {
      const invalidLocationIds = [
        ['invalid-uuid-format'],
        [''],
        [123],
        'not-an-array'
      ]

      for (const locationIds of invalidLocationIds) {
        const data = { ...validTourData, locationIds }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for non-existent locationIds', async () => {
      const data = {
        ...validTourData,
        locationIds: ['non-existent-location-id']
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(400)
    })
  })

  describe('Audit Logging', () => {
    it('should create audit log entry for tour creation', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(validTourData),
      })

      expect(response.status).toBe(201)

      // Audit log verification would be done through separate endpoint
      // or database query in integration tests
    })
  })

  describe('Data Integrity', () => {
    it('should maintain referential integrity with locations', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(validTourData),
      })

      const tour = await response.json()

      // Verify that location relationships were created correctly
      expect(tour.locations.length).toBe(validTourData.locationIds.length)

      tour.locations.forEach((location: any) => {
        expect(location).toHaveProperty('id')
        expect(location).toHaveProperty('name')
        expect(location).toHaveProperty('country')
        expect(location).toHaveProperty('slug')
      })
    })

    it('should set createdAt and updatedAt to same value for new tour', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify(validTourData),
      })

      const tour = await response.json()
      expect(tour.createdAt).toBe(tour.updatedAt)
    })
  })
})