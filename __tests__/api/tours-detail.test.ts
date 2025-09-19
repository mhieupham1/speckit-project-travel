/**
 * Contract Test: GET /api/tours/[slug]
 *
 * This test validates the tour detail API endpoint contract
 * according to the OpenAPI specification in contracts/tours-api.yaml
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4
 */

describe('GET /api/tours/[slug] - Contract Test', () => {
  const baseUrl = 'http://localhost:3000'
  const validSlug = 'vietnam-adventure'
  const invalidSlug = 'non-existent-tour'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Response Schema Validation', () => {
    it('should return tour details with correct structure for valid slug', async () => {
      // This test will fail until API is implemented
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toContain('application/json')

      const tour = await response.json()

      // Validate tour detail structure matches OpenAPI spec
      expect(tour).toHaveProperty('id')
      expect(tour).toHaveProperty('slug')
      expect(tour).toHaveProperty('title')
      expect(tour).toHaveProperty('summary')
      expect(tour).toHaveProperty('descriptionMd')
      expect(tour).toHaveProperty('basePrice')
      expect(tour).toHaveProperty('currency')
      expect(tour).toHaveProperty('durationDays')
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

      // Validate arrays
      expect(Array.isArray(tour.images)).toBe(true)
      expect(Array.isArray(tour.locations)).toBe(true)
      expect(Array.isArray(tour.departures)).toBe(true)

      // Validate slug matches requested slug
      expect(tour.slug).toBe(validSlug)
    })

    it('should validate image structure in tour details', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      if (tour.images.length > 0) {
        const image = tour.images[0]
        expect(image).toHaveProperty('id')
        expect(image).toHaveProperty('url')
        expect(image).toHaveProperty('alt')
        expect(image).toHaveProperty('width')
        expect(image).toHaveProperty('height')
        expect(image).toHaveProperty('orderIndex')

        expect(typeof image.id).toBe('string')
        expect(typeof image.url).toBe('string')
        expect(typeof image.alt).toBe('string')
        expect(typeof image.width).toBe('number')
        expect(typeof image.height).toBe('number')
        expect(typeof image.orderIndex).toBe('number')

        // Validate image URL format
        expect(image.url).toMatch(/^https?:\/\//)

        // Validate positive dimensions
        expect(image.width).toBeGreaterThan(0)
        expect(image.height).toBeGreaterThan(0)
      }
    })

    it('should validate location structure in tour details', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      expect(tour.locations.length).toBeGreaterThan(0)

      const location = tour.locations[0]
      expect(location).toHaveProperty('id')
      expect(location).toHaveProperty('name')
      expect(location).toHaveProperty('country')
      expect(location).toHaveProperty('slug')

      expect(typeof location.id).toBe('string')
      expect(typeof location.name).toBe('string')
      expect(typeof location.country).toBe('string')
      expect(typeof location.slug).toBe('string')
    })

    it('should validate departure structure in tour details', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      if (tour.departures.length > 0) {
        const departure = tour.departures[0]
        expect(departure).toHaveProperty('id')
        expect(departure).toHaveProperty('tourId')
        expect(departure).toHaveProperty('departDate')
        expect(departure).toHaveProperty('seatsTotal')
        expect(departure).toHaveProperty('seatsLeft')
        expect(departure).toHaveProperty('price')

        expect(typeof departure.id).toBe('string')
        expect(typeof departure.tourId).toBe('string')
        expect(typeof departure.departDate).toBe('string')
        expect(typeof departure.seatsTotal).toBe('number')
        expect(typeof departure.seatsLeft).toBe('number')
        expect(typeof departure.price).toBe('number')

        // Validate date format (YYYY-MM-DD)
        expect(departure.departDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)

        // Validate logical constraints
        expect(departure.seatsLeft).toBeGreaterThanOrEqual(0)
        expect(departure.seatsLeft).toBeLessThanOrEqual(departure.seatsTotal)
        expect(departure.seatsTotal).toBeGreaterThan(0)
        expect(departure.price).toBeGreaterThan(0)

        // Validate departure is in the future
        expect(new Date(departure.departDate)).toBeGreaterThan(new Date())
      }
    })

    it('should only return departures in the future', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      const now = new Date()
      tour.departures.forEach((departure: any) => {
        expect(new Date(departure.departDate)).toBeGreaterThan(now)
      })
    })

    it('should order departures by date ascending', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      if (tour.departures.length > 1) {
        for (let i = 1; i < tour.departures.length; i++) {
          const prevDate = new Date(tour.departures[i - 1].departDate)
          const currDate = new Date(tour.departures[i].departDate)
          expect(currDate).toBeGreaterThanOrEqual(prevDate)
        }
      }
    })

    it('should order images by orderIndex ascending', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      if (tour.images.length > 1) {
        for (let i = 1; i < tour.images.length; i++) {
          expect(tour.images[i].orderIndex).toBeGreaterThanOrEqual(tour.images[i - 1].orderIndex)
        }
      }
    })
  })

  describe('Error Handling', () => {
    it('should return 404 for non-existent tour slug', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${invalidSlug}`)

      expect(response.status).toBe(404)
      expect(response.headers.get('content-type')).toContain('application/json')

      const error = await response.json()
      expect(error).toHaveProperty('error')
      expect(error).toHaveProperty('message')
      expect(error.message).toContain('not found')
    })

    it('should return 404 for inactive tours', async () => {
      // Test with a tour that exists but is inactive
      const inactiveSlug = 'inactive-tour'
      const response = await fetch(`${baseUrl}/api/tours/${inactiveSlug}`)

      expect(response.status).toBe(404)
    })

    it('should handle invalid slug characters gracefully', async () => {
      const invalidSlug = 'invalid@slug#with$special%chars'
      const response = await fetch(`${baseUrl}/api/tours/${encodeURIComponent(invalidSlug)}`)

      expect(response.status).toBe(404)
    })

    it('should handle very long slug gracefully', async () => {
      const longSlug = 'a'.repeat(1000)
      const response = await fetch(`${baseUrl}/api/tours/${longSlug}`)

      expect(response.status).toBe(404)
    })
  })

  describe('Performance Requirements', () => {
    it('should respond within 500ms (TTFB requirement)', async () => {
      const startTime = Date.now()
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const endTime = Date.now()

      expect(response.status).toBe(200)
      expect(endTime - startTime).toBeLessThan(500)
    })
  })

  describe('SEO and Metadata', () => {
    it('should include proper cache headers for static content', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)

      expect(response.status).toBe(200)
      // Should include cache headers for ISR
      expect(response.headers.get('cache-control')).toBeTruthy()
    })
  })

  describe('Data Integrity', () => {
    it('should ensure tour has at least one location', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      expect(tour.locations.length).toBeGreaterThan(0)
    })

    it('should calculate price correctly based on priceOverride', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      tour.departures.forEach((departure: any) => {
        // If priceOverride exists, price should equal priceOverride
        // Otherwise, price should equal basePrice
        if (departure.priceOverride) {
          expect(departure.price).toBe(departure.priceOverride)
        } else {
          expect(departure.price).toBe(tour.basePrice)
        }
      })
    })

    it('should enforce maximum 10 images per tour', async () => {
      const response = await fetch(`${baseUrl}/api/tours/${validSlug}`)
      const tour = await response.json()

      expect(tour.images.length).toBeLessThanOrEqual(10)
    })
  })
})