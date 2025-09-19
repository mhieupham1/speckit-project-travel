/**
 * Contract Test: POST /api/admin/upload
 *
 * This test validates the admin image upload API endpoint contract
 * according to the OpenAPI specification in contracts/tours-api.yaml
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4
 */

describe('POST /api/admin/upload - Contract Test', () => {
  const baseUrl = 'http://localhost:3000'
  const endpoint = `${baseUrl}/api/admin/upload`

  // Mock admin authentication token
  const adminToken = 'mock-admin-jwt-token'
  const userToken = 'mock-user-jwt-token'

  // Mock tour ID for testing
  const validTourId = 'valid-tour-uuid-123'
  const invalidTourId = 'invalid-tour-uuid'

  // Mock image file data
  const createMockImageFile = (name: string, size: number, type: string) => {
    const buffer = Buffer.alloc(size)
    return new File([buffer], name, { type })
  }

  const validImageFile = createMockImageFile('test-image.jpg', 1024 * 1024, 'image/jpeg') // 1MB
  const validPngFile = createMockImageFile('test-image.png', 512 * 1024, 'image/png') // 512KB
  const largeImageFile = createMockImageFile('large-image.jpg', 10 * 1024 * 1024, 'image/jpeg') // 10MB
  const invalidFile = createMockImageFile('document.pdf', 1024 * 100, 'application/pdf')

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Authentication and Authorization', () => {
    it('should return 401 for missing authorization header', async () => {
      // This test will fail until API is implemented
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Test image')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      })

      expect(response.status).toBe(401)
      expect(response.headers.get('content-type')).toContain('application/json')

      const error = await response.json()
      expect(error).toHaveProperty('error')
      expect(error).toHaveProperty('message')
    })

    it('should return 403 for non-admin user', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Test image')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${userToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(403)
    })
  })

  describe('Successful Image Upload', () => {
    it('should upload image with valid data and return image object', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Beautiful landscape view')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(201)
      expect(response.headers.get('content-type')).toContain('application/json')

      const image = await response.json()

      // Validate response structure matches Image schema
      expect(image).toHaveProperty('id')
      expect(image).toHaveProperty('url')
      expect(image).toHaveProperty('alt')
      expect(image).toHaveProperty('width')
      expect(image).toHaveProperty('height')
      expect(image).toHaveProperty('orderIndex')

      // Validate data types
      expect(typeof image.id).toBe('string')
      expect(typeof image.url).toBe('string')
      expect(typeof image.alt).toBe('string')
      expect(typeof image.width).toBe('number')
      expect(typeof image.height).toBe('number')
      expect(typeof image.orderIndex).toBe('number')

      // Validate input data was saved correctly
      expect(image.alt).toBe('Beautiful landscape view')
      expect(image.orderIndex).toBe(0)

      // Validate generated fields
      expect(image.id).toMatch(/^[a-z0-9]+$/)
      expect(image.url).toMatch(/^https?:\/\//)
      expect(image.width).toBeGreaterThan(0)
      expect(image.height).toBeGreaterThan(0)

      // Validate URL points to MinIO storage
      expect(image.url).toContain('tour-media')
    })

    it('should upload JPEG image successfully', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'JPEG test image')
      formData.append('orderIndex', '1')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(201)
    })

    it('should upload PNG image successfully', async () => {
      const formData = new FormData()
      formData.append('file', validPngFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'PNG test image')
      formData.append('orderIndex', '2')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(201)
    })

    it('should generate thumbnail at 1200px width', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Thumbnail test')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      const image = await response.json()

      // Should generate thumbnail with max width of 1200px
      expect(image.width).toBeLessThanOrEqual(1200)

      // If original was larger than 1200px, should be resized
      // If original was smaller, should keep original dimensions
    })

    it('should handle multiple uploads for same tour', async () => {
      const uploads = []

      for (let i = 0; i < 3; i++) {
        const formData = new FormData()
        formData.append('file', validImageFile)
        formData.append('tourId', validTourId)
        formData.append('alt', `Test image ${i + 1}`)
        formData.append('orderIndex', i.toString())

        uploads.push(fetch(endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${adminToken}`,
          },
          body: formData,
        }))
      }

      const responses = await Promise.all(uploads)

      responses.forEach(response => {
        expect(response.status).toBe(201)
      })
    })

    it('should upload without explicit orderIndex (auto-assign)', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Auto-order image')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(201)

      const image = await response.json()
      expect(typeof image.orderIndex).toBe('number')
      expect(image.orderIndex).toBeGreaterThanOrEqual(0)
    })
  })

  describe('Validation Errors (400 Bad Request)', () => {
    it('should return 400 for missing file', async () => {
      const formData = new FormData()
      formData.append('tourId', validTourId)
      formData.append('alt', 'Missing file')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for missing tourId', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('alt', 'Missing tour ID')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for missing alt text', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for invalid file type', async () => {
      const formData = new FormData()
      formData.append('file', invalidFile) // PDF file
      formData.append('tourId', validTourId)
      formData.append('alt', 'Invalid file type')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.message).toContain('image')
    })

    it('should return 400 for file too large', async () => {
      const formData = new FormData()
      formData.append('file', largeImageFile) // 10MB file
      formData.append('tourId', validTourId)
      formData.append('alt', 'Too large file')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.message).toContain('size')
    })

    it('should return 400 for invalid UUID format in tourId', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', 'invalid-uuid-format')
      formData.append('alt', 'Invalid tour ID')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 for invalid orderIndex', async () => {
      const invalidOrderIndexes = [-1, 'not-a-number', 1000]

      for (const orderIndex of invalidOrderIndexes) {
        const formData = new FormData()
        formData.append('file', validImageFile)
        formData.append('tourId', validTourId)
        formData.append('alt', 'Invalid order')
        formData.append('orderIndex', orderIndex.toString())

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${adminToken}`,
          },
          body: formData,
        })

        expect(response.status).toBe(400)
      }
    })

    it('should return 400 for non-existent tour', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', invalidTourId)
      formData.append('alt', 'Non-existent tour')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)
    })

    it('should return 400 when tour already has 10 images', async () => {
      // This test assumes the tour already has 10 images
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', 'tour-with-max-images')
      formData.append('alt', 'Exceeds limit')
      formData.append('orderIndex', '10')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(400)

      const error = await response.json()
      expect(error.message).toContain('maximum')
      expect(error.message).toContain('10')
    })

    it('should return 400 for duplicate orderIndex on same tour', async () => {
      // First upload
      const formData1 = new FormData()
      formData1.append('file', validImageFile)
      formData1.append('tourId', validTourId)
      formData1.append('alt', 'First image')
      formData1.append('orderIndex', '0')

      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData1,
      })

      // Second upload with same orderIndex
      const formData2 = new FormData()
      formData2.append('file', validImageFile)
      formData2.append('tourId', validTourId)
      formData2.append('alt', 'Duplicate order')
      formData2.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData2,
      })

      expect(response.status).toBe(400)
    })
  })

  describe('MinIO Integration', () => {
    it('should store image in correct MinIO bucket', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'MinIO test')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      const image = await response.json()

      // URL should point to tour-media bucket
      expect(image.url).toContain('tour-media')
      expect(image.url).toContain('localhost:9000') // Development MinIO endpoint
    })

    it('should generate unique filename to prevent conflicts', async () => {
      const uploads = []

      // Upload same filename multiple times
      for (let i = 0; i < 3; i++) {
        const formData = new FormData()
        formData.append('file', validImageFile)
        formData.append('tourId', validTourId)
        formData.append('alt', `Unique filename test ${i}`)
        formData.append('orderIndex', i.toString())

        uploads.push(fetch(endpoint, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${adminToken}`,
          },
          body: formData,
        }))
      }

      const responses = await Promise.all(uploads)
      const images = await Promise.all(responses.map(r => r.json()))

      // All URLs should be different
      const urls = images.map(img => img.url)
      const uniqueUrls = new Set(urls)
      expect(uniqueUrls.size).toBe(urls.length)
    })
  })

  describe('Audit Logging', () => {
    it('should create audit log entry for image upload', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Audit test')
      formData.append('orderIndex', '0')

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })

      expect(response.status).toBe(201)

      // Audit log verification would be done through separate endpoint
      // or database query in integration tests
    })
  })

  describe('Performance', () => {
    it('should handle image processing within reasonable time', async () => {
      const formData = new FormData()
      formData.append('file', validImageFile)
      formData.append('tourId', validTourId)
      formData.append('alt', 'Performance test')
      formData.append('orderIndex', '0')

      const startTime = Date.now()
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
        body: formData,
      })
      const endTime = Date.now()

      expect(response.status).toBe(201)
      expect(endTime - startTime).toBeLessThan(10000) // 10 seconds for image processing
    })
  })
})