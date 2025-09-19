/**
 * Contract Test: GET /api/tours with filtering
 *
 * This test validates the tours listing API endpoint contract
 * according to the OpenAPI specification in contracts/tours-api.yaml
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4
 */

import { NextRequest } from 'next/server'

describe('GET /api/tours - Contract Test', () => {
  const baseUrl = 'http://localhost:3000'

  beforeEach(() => {
    // Reset fetch mock
    jest.clearAllMocks()
  })

  describe('Response Schema Validation', () => {
    it('should return tours list with correct structure', async () => {
      // This test will fail until API is implemented
      const response = await fetch(`${baseUrl}/api/tours`)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toContain('application/json')

      const data = await response.json()

      // Validate response structure matches OpenAPI spec
      expect(data).toHaveProperty('tours')
      expect(data).toHaveProperty('pagination')
      expect(data).toHaveProperty('filters')

      // Validate tours array structure
      expect(Array.isArray(data.tours)).toBe(true)

      if (data.tours.length > 0) {
        const tour = data.tours[0]
        expect(tour).toHaveProperty('id')
        expect(tour).toHaveProperty('slug')
        expect(tour).toHaveProperty('title')
        expect(tour).toHaveProperty('summary')
        expect(tour).toHaveProperty('basePrice')
        expect(tour).toHaveProperty('currency')
        expect(tour).toHaveProperty('durationDays')
        expect(tour).toHaveProperty('image')
        expect(tour).toHaveProperty('locations')
        expect(tour).toHaveProperty('nextDeparture')
      }

      // Validate pagination structure
      expect(data.pagination).toHaveProperty('page')
      expect(data.pagination).toHaveProperty('limit')
      expect(data.pagination).toHaveProperty('total')
      expect(data.pagination).toHaveProperty('totalPages')
      expect(data.pagination).toHaveProperty('hasNext')
      expect(data.pagination).toHaveProperty('hasPrev')

      // Validate filters structure
      expect(data.filters).toHaveProperty('locations')
      expect(data.filters).toHaveProperty('priceRange')
      expect(Array.isArray(data.filters.locations)).toBe(true)
    })

    it('should handle search parameter correctly', async () => {
      const searchTerm = 'vietnam'
      const response = await fetch(`${baseUrl}/api/tours?search=${searchTerm}`)

      expect(response.status).toBe(200)
      const data = await response.json()

      // Validate that search filtering works
      expect(data.tours.every((tour: any) =>
        tour.title.toLowerCase().includes(searchTerm) ||
        tour.summary.toLowerCase().includes(searchTerm)
      )).toBe(true)
    })

    it('should handle location filter correctly', async () => {
      const location = 'vietnam'
      const response = await fetch(`${baseUrl}/api/tours?location=${location}`)

      expect(response.status).toBe(200)
      const data = await response.json()

      // Validate that location filtering works
      expect(data.tours.every((tour: any) =>
        tour.locations.some((loc: any) => loc.slug === location)
      )).toBe(true)
    })

    it('should handle price range filters correctly', async () => {
      const minPrice = 500
      const maxPrice = 1000
      const response = await fetch(`${baseUrl}/api/tours?minPrice=${minPrice}&maxPrice=${maxPrice}`)

      expect(response.status).toBe(200)
      const data = await response.json()

      // Validate that price filtering works
      expect(data.tours.every((tour: any) =>
        tour.basePrice >= minPrice && tour.basePrice <= maxPrice
      )).toBe(true)
    })

    it('should handle date filter correctly', async () => {
      const date = '2025-01-01'
      const response = await fetch(`${baseUrl}/api/tours?date=${date}`)

      expect(response.status).toBe(200)
      const data = await response.json()

      // Validate that tours have departures on or after the specified date
      expect(data.tours.every((tour: any) =>
        tour.nextDeparture && new Date(tour.nextDeparture.departDate) >= new Date(date)
      )).toBe(true)
    })

    it('should handle pagination parameters correctly', async () => {
      const page = 2
      const limit = 5
      const response = await fetch(`${baseUrl}/api/tours?page=${page}&limit=${limit}`)

      expect(response.status).toBe(200)
      const data = await response.json()

      // Validate pagination
      expect(data.pagination.page).toBe(page)
      expect(data.pagination.limit).toBe(limit)
      expect(data.tours.length).toBeLessThanOrEqual(limit)
    })

    it('should return 400 for invalid pagination parameters', async () => {
      const response = await fetch(`${baseUrl}/api/tours?page=0`)
      expect(response.status).toBe(400)

      const response2 = await fetch(`${baseUrl}/api/tours?limit=100`)
      expect(response2.status).toBe(400)
    })

    it('should return empty results when no tours match filters', async () => {
      const response = await fetch(`${baseUrl}/api/tours?search=nonexistentterm12345`)

      expect(response.status).toBe(200)
      const data = await response.json()

      expect(data.tours).toHaveLength(0)
      expect(data.pagination.total).toBe(0)
    })
  })

  describe('Performance Requirements', () => {
    it('should respond within 500ms (TTFB requirement)', async () => {
      const startTime = Date.now()
      const response = await fetch(`${baseUrl}/api/tours`)
      const endTime = Date.now()

      expect(response.status).toBe(200)
      expect(endTime - startTime).toBeLessThan(500)
    })
  })

  describe('Query Parameter Validation', () => {
    it('should handle all valid query parameters', async () => {
      const params = new URLSearchParams({
        search: 'adventure',
        location: 'vietnam',
        minPrice: '500',
        maxPrice: '1000',
        date: '2025-01-01',
        page: '1',
        limit: '12'
      })

      const response = await fetch(`${baseUrl}/api/tours?${params}`)
      expect(response.status).toBe(200)
    })

    it('should ignore unknown query parameters', async () => {
      const response = await fetch(`${baseUrl}/api/tours?unknown=value`)
      expect(response.status).toBe(200)
    })
  })
})