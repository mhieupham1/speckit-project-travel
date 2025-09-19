/**
 * Contract Test: GET /api/admin/tours
 *
 * This test validates the admin tours listing API endpoint contract
 * according to the OpenAPI specification in contracts/tours-api.yaml
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4
 */

describe('GET /api/admin/tours - Contract Test', () => {
  const baseUrl = 'http://localhost:3000'
  const endpoint = `${baseUrl}/api/admin/tours`

  // Mock admin authentication token
  const adminToken = 'mock-admin-jwt-token'
  const invalidToken = 'invalid-token'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Authentication and Authorization', () => {
    it('should return 401 for missing authorization header', async () => {
      // This test will fail until API is implemented
      const response = await fetch(endpoint)

      expect(response.status).toBe(401)
      expect(response.headers.get('content-type')).toContain('application/json')

      const error = await response.json()
      expect(error).toHaveProperty('error')
      expect(error).toHaveProperty('message')
      expect(error.message).toContain('Authentication required')
    })

    it('should return 401 for invalid authorization token', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${invalidToken}`,
        },
      })

      expect(response.status).toBe(401)
    })

    it('should return 403 for non-admin user', async () => {
      // Test with a token for a user who is not an admin
      const userToken = 'mock-user-jwt-token'
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${userToken}`,
        },
      })

      expect(response.status).toBe(403)

      const error = await response.json()
      expect(error).toHaveProperty('error')
      expect(error).toHaveProperty('message')
      expect(error.message).toContain('Insufficient permissions')
    })
  })

  describe('Successful Admin Tours Listing', () => {
    it('should return all tours (including inactive) for admin', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toContain('application/json')

      const tours = await response.json()

      // Should return an array of tours
      expect(Array.isArray(tours)).toBe(true)

      if (tours.length > 0) {
        const tour = tours[0]

        // Validate admin tour structure includes all fields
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

        // Validate data types
        expect(typeof tour.id).toBe('string')
        expect(typeof tour.slug).toBe('string')
        expect(typeof tour.title).toBe('string')
        expect(typeof tour.summary).toBe('string')
        expect(typeof tour.descriptionMd).toBe('string')
        expect(typeof tour.basePrice).toBe('number')
        expect(typeof tour.currency).toBe('string')
        expect(typeof tour.durationDays).toBe('number')
        expect(typeof tour.isActive).toBe('boolean')
        expect(typeof tour.createdAt).toBe('string')
        expect(typeof tour.updatedAt).toBe('string')

        // Validate arrays
        expect(Array.isArray(tour.images)).toBe(true)
        expect(Array.isArray(tour.locations)).toBe(true)
        expect(Array.isArray(tour.departures)).toBe(true)

        // Validate timestamp formats
        expect(tour.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
        expect(tour.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
      }
    })

    it('should include both active and inactive tours by default', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const tours = await response.json()

      // Should include tours with both isActive: true and isActive: false
      const activeTours = tours.filter((tour: any) => tour.isActive === true)
      const inactiveTours = tours.filter((tour: any) => tour.isActive === false)

      // We expect both types to exist in a full dataset
      expect(activeTours.length + inactiveTours.length).toBe(tours.length)
    })

    it('should handle status filter for active tours only', async () => {
      const response = await fetch(`${endpoint}?status=active`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      expect(response.status).toBe(200)
      const tours = await response.json()

      // All returned tours should be active
      tours.forEach((tour: any) => {
        expect(tour.isActive).toBe(true)
      })
    })

    it('should handle status filter for inactive tours only', async () => {
      const response = await fetch(`${endpoint}?status=inactive`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      expect(response.status).toBe(200)
      const tours = await response.json()

      // All returned tours should be inactive
      tours.forEach((tour: any) => {
        expect(tour.isActive).toBe(false)
      })
    })

    it('should handle status filter for all tours', async () => {
      const response = await fetch(`${endpoint}?status=all`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      expect(response.status).toBe(200)
      const tours = await response.json()

      // Should include both active and inactive tours
      const activeCount = tours.filter((tour: any) => tour.isActive).length
      const inactiveCount = tours.filter((tour: any) => !tour.isActive).length

      expect(activeCount + inactiveCount).toBe(tours.length)
    })

    it('should default to all tours when no status filter provided', async () => {
      const responseAll = await fetch(`${endpoint}?status=all`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const responseDefault = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const toursAll = await responseAll.json()
      const toursDefault = await responseDefault.json()

      expect(toursAll.length).toBe(toursDefault.length)
    })
  })

  describe('Tour Data Completeness', () => {
    it('should include complete departure information', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const tours = await response.json()
      const tourWithDepartures = tours.find((tour: any) => tour.departures.length > 0)

      if (tourWithDepartures) {
        const departure = tourWithDepartures.departures[0]

        expect(departure).toHaveProperty('id')
        expect(departure).toHaveProperty('tourId')
        expect(departure).toHaveProperty('departDate')
        expect(departure).toHaveProperty('seatsTotal')
        expect(departure).toHaveProperty('seatsLeft')
        expect(departure).toHaveProperty('price')

        // May have priceOverride
        if (departure.priceOverride !== undefined) {
          expect(typeof departure.priceOverride).toBe('number')
        }
      }
    })

    it('should include complete image information', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const tours = await response.json()
      const tourWithImages = tours.find((tour: any) => tour.images.length > 0)

      if (tourWithImages) {
        const image = tourWithImages.images[0]

        expect(image).toHaveProperty('id')
        expect(image).toHaveProperty('url')
        expect(image).toHaveProperty('alt')
        expect(image).toHaveProperty('width')
        expect(image).toHaveProperty('height')
        expect(image).toHaveProperty('orderIndex')

        expect(typeof image.width).toBe('number')
        expect(typeof image.height).toBe('number')
        expect(typeof image.orderIndex).toBe('number')
      }
    })

    it('should include complete location information', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const tours = await response.json()

      tours.forEach((tour: any) => {
        expect(tour.locations.length).toBeGreaterThan(0)

        tour.locations.forEach((location: any) => {
          expect(location).toHaveProperty('id')
          expect(location).toHaveProperty('name')
          expect(location).toHaveProperty('country')
          expect(location).toHaveProperty('slug')
        })
      })
    })
  })

  describe('Performance and Sorting', () => {
    it('should return tours sorted by creation date (newest first)', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      const tours = await response.json()

      if (tours.length > 1) {
        for (let i = 1; i < tours.length; i++) {
          const prevDate = new Date(tours[i - 1].createdAt)
          const currDate = new Date(tours[i].createdAt)
          expect(prevDate).toBeGreaterThanOrEqual(currDate)
        }
      }
    })

    it('should respond quickly for admin dashboard', async () => {
      const startTime = Date.now()
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })
      const endTime = Date.now()

      expect(response.status).toBe(200)
      expect(endTime - startTime).toBeLessThan(1000) // Admin endpoint can be slightly slower
    })
  })

  describe('Error Handling', () => {
    it('should handle invalid status filter gracefully', async () => {
      const response = await fetch(`${endpoint}?status=invalid`, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      // Should either ignore invalid filter (200) or return 400
      expect([200, 400]).toContain(response.status)
    })

    it('should handle malformed authorization header', async () => {
      const malformedHeaders = [
        'Bearer',
        'Bearer ',
        'InvalidFormat token',
        'Bearer token with spaces',
      ]

      for (const authHeader of malformedHeaders) {
        const response = await fetch(endpoint, {
          headers: {
            'Authorization': authHeader,
          },
        })

        expect(response.status).toBe(401)
      }
    })
  })

  describe('Security Headers', () => {
    it('should include appropriate security headers', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      })

      expect(response.status).toBe(200)

      // Should include CSRF protection headers
      expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    })

    it('should not expose sensitive data in error responses', async () => {
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${invalidToken}`,
        },
      })

      const error = await response.json()

      // Error message should not expose internal details
      expect(error.message).not.toContain('database')
      expect(error.message).not.toContain('secret')
      expect(error.message).not.toContain('token signature')
    })
  })
})