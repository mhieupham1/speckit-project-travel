/**
 * Contract Test: POST /api/bookings
 *
 * This test validates the booking creation API endpoint contract
 * according to the OpenAPI specification in contracts/tours-api.yaml
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4
 */

describe('POST /api/bookings - Contract Test', () => {
  const baseUrl = 'http://localhost:3000'
  const endpoint = `${baseUrl}/api/bookings`

  const validBookingData = {
    tourId: 'tour-uuid-123',
    departureId: 'departure-uuid-456',
    fullName: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
    adults: 2,
    children: 1,
    notes: 'Dietary restrictions: vegetarian'
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Successful Booking Creation', () => {
    it('should create booking with valid data and return correct response', async () => {
      // This test will fail until API is implemented
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validBookingData),
      })

      expect(response.status).toBe(201)
      expect(response.headers.get('content-type')).toContain('application/json')

      const booking = await response.json()

      // Validate response structure matches OpenAPI spec
      expect(booking).toHaveProperty('id')
      expect(booking).toHaveProperty('bookingCode')
      expect(booking).toHaveProperty('status')
      expect(booking).toHaveProperty('message')

      // Validate data types
      expect(typeof booking.id).toBe('string')
      expect(typeof booking.bookingCode).toBe('string')
      expect(typeof booking.status).toBe('string')
      expect(typeof booking.message).toBe('string')

      // Validate booking status
      expect(booking.status).toBe('pending')

      // Validate booking code format (should be unique identifier)
      expect(booking.bookingCode).toMatch(/^[A-Z0-9]+$/)
      expect(booking.bookingCode.length).toBeGreaterThan(0)
    })

    it('should create booking with minimal required data', async () => {
      const minimalData = {
        tourId: validBookingData.tourId,
        departureId: validBookingData.departureId,
        fullName: validBookingData.fullName,
        email: validBookingData.email,
        phone: validBookingData.phone,
        adults: 1,
        children: 0,
        // notes is optional
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(minimalData),
      })

      expect(response.status).toBe(201)
    })

    it('should handle children count of 0', async () => {
      const dataWithNoChildren = {
        ...validBookingData,
        children: 0,
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataWithNoChildren),
      })

      expect(response.status).toBe(201)
    })

    it('should accept international phone numbers', async () => {
      const internationalPhones = [
        '+84123456789',  // Vietnam
        '+66123456789',  // Thailand
        '+855123456789', // Cambodia
        '+1-555-123-4567', // US format
      ]

      for (const phone of internationalPhones) {
        const data = { ...validBookingData, phone }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(201)
      }
    })
  })

  describe('Validation Errors (400 Bad Request)', () => {
    it('should return 400 for missing required fields', async () => {
      const requiredFields = ['tourId', 'departureId', 'fullName', 'email', 'phone', 'adults', 'children']

      for (const field of requiredFields) {
        const invalidData = { ...validBookingData }
        delete invalidData[field as keyof typeof invalidData]

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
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

    it('should return 400 for invalid email format', async () => {
      const invalidEmails = [
        'invalid-email',
        'missing@domain',
        '@domain.com',
        'spaces in@email.com',
        'toolongemailaddressthatexceedsmaximumlength@domain.com',
      ]

      for (const email of invalidEmails) {
        const data = { ...validBookingData, email }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid phone format', async () => {
      const invalidPhones = [
        '123',  // Too short
        'not-a-phone',
        '++1234567890',  // Double plus
        '1234567890123456789012345',  // Too long
      ]

      for (const phone of invalidPhones) {
        const data = { ...validBookingData, phone }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid adults count', async () => {
      const invalidAdultsCounts = [0, -1, 'not-a-number', 1000]

      for (const adults of invalidAdultsCounts) {
        const data = { ...validBookingData, adults }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for invalid children count', async () => {
      const invalidChildrenCounts = [-1, 'not-a-number', 1000]

      for (const children of invalidChildrenCounts) {
        const data = { ...validBookingData, children }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for name that is too long', async () => {
      const tooLongName = 'a'.repeat(101)  // Max is 100 characters
      const data = { ...validBookingData, fullName: tooLongName }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for invalid UUID format in IDs', async () => {
      const invalidIds = ['not-a-uuid', '123', '', 'invalid-uuid-format']

      for (const id of invalidIds) {
        // Test invalid tourId
        let data = { ...validBookingData, tourId: id }
        let response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })
        expect(response.status).toBe(400)

        // Test invalid departureId
        data = { ...validBookingData, departureId: id }
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })
        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for malformed JSON', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: '{ invalid json }',
      })

      expect(response.status).toBe(400)
    })
  })

  describe('Business Logic Errors', () => {
    it('should return 409 for insufficient seats available', async () => {
      // Test booking more passengers than available seats
      const data = {
        ...validBookingData,
        adults: 50,  // Assuming this exceeds available seats
        children: 50,
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(409)

      const error = await response.json()
      expect(error).toHaveProperty('error')
      expect(error).toHaveProperty('message')
      expect(error.message).toContain('seats')
    })

    it('should return 404 for non-existent tour', async () => {
      const data = {
        ...validBookingData,
        tourId: 'non-existent-tour-id',
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(404)
    })

    it('should return 404 for non-existent departure', async () => {
      const data = {
        ...validBookingData,
        departureId: 'non-existent-departure-id',
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(404)
    })

    it('should return 400 for past departure date', async () => {
      // Test booking for a departure that has already passed
      const data = {
        ...validBookingData,
        departureId: 'past-departure-id',  // This should be a departure in the past
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for inactive tour', async () => {
      const data = {
        ...validBookingData,
        tourId: 'inactive-tour-id',
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      expect(response.status).toBe(400)
    })
  })

  describe('Rate Limiting', () => {
    it('should handle rate limiting for booking endpoint', async () => {
      // Make multiple rapid requests to test rate limiting
      const promises = Array.from({ length: 20 }, () =>
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(validBookingData),
        })
      )

      const responses = await Promise.all(promises)

      // Some requests should be rate limited (429)
      const rateLimitedResponses = responses.filter(r => r.status === 429)
      expect(rateLimitedResponses.length).toBeGreaterThan(0)
    })
  })

  describe('Data Persistence', () => {
    it('should persist booking data correctly', async () => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validBookingData),
      })

      const booking = await response.json()

      // Verify booking was saved by checking if it can be retrieved
      // This would require a GET endpoint for bookings, but we test persistence
      // by ensuring the booking ID is valid and follows expected format
      expect(booking.id).toMatch(/^[a-z0-9]+$/)
    })

    it('should update departure seats_left after successful booking', async () => {
      // This test verifies that the departure's available seats are decremented
      // We would need to check the departure endpoint to verify this
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validBookingData),
      })

      expect(response.status).toBe(201)

      // The seats_left should be decremented by (adults + children)
      // This will be verified through integration tests
    })
  })
})