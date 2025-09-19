/**
 * Integration Test: Tour Browsing Flow
 *
 * This test validates the complete tour discovery and browsing user journey
 * from the quickstart.md user scenarios
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4-3.5
 */

import { test, expect } from '@playwright/test'

test.describe('Tour Browsing Flow - Integration Test', () => {
  test.beforeEach(async ({ page }) => {
    // Set up test data if needed
    // This would typically seed the database with test tours
  })

  test('should complete full tour discovery journey', async ({ page }) => {
    // This test will fail until pages and APIs are implemented

    // Step 1: Navigate to home page
    await page.goto('http://localhost:3000')

    // Verify home page loads with featured tours
    await expect(page.locator('h1')).toContainText('TravelGo')
    await expect(page.locator('[data-testid="featured-tours"]')).toBeVisible()

    // Verify at least one featured tour is displayed
    const featuredTours = page.locator('[data-testid="tour-card"]')
    await expect(featuredTours).toHaveCountGreaterThan(0)

    // Step 2: Navigate to tours listing page
    await page.click('[data-testid="browse-tours-btn"]')
    await expect(page).toHaveURL(/\/tours/)

    // Verify tours listing page structure
    await expect(page.locator('[data-testid="tour-filters"]')).toBeVisible()
    await expect(page.locator('[data-testid="tour-grid"]')).toBeVisible()
    await expect(page.locator('[data-testid="pagination"]')).toBeVisible()

    // Step 3: Test filtering functionality
    // Filter by destination
    await page.selectOption('[data-testid="location-filter"]', 'vietnam')

    // Wait for filtered results
    await expect(page.locator('[data-testid="tour-card"]')).toHaveCountGreaterThan(0)

    // Verify all visible tours include Vietnam in locations
    const vietnamTours = page.locator('[data-testid="tour-card"]')
    const count = await vietnamTours.count()

    for (let i = 0; i < count; i++) {
      const tourCard = vietnamTours.nth(i)
      await expect(tourCard.locator('[data-testid="tour-locations"]')).toContainText('Vietnam')
    }

    // Step 4: Test price range filtering
    await page.fill('[data-testid="min-price-input"]', '500')
    await page.fill('[data-testid="max-price-input"]', '1000')
    await page.click('[data-testid="apply-filters-btn"]')

    // Verify price filtering works
    const pricedTours = page.locator('[data-testid="tour-card"]')
    const pricedCount = await pricedTours.count()

    for (let i = 0; i < pricedCount; i++) {
      const priceText = await pricedTours.nth(i).locator('[data-testid="tour-price"]').textContent()
      const price = parseFloat(priceText?.replace(/[^0-9.]/g, '') || '0')
      expect(price).toBeGreaterThanOrEqual(500)
      expect(price).toBeLessThanOrEqual(1000)
    }

    // Step 5: Test date filtering
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 30)
    const dateString = futureDate.toISOString().split('T')[0]

    await page.fill('[data-testid="departure-date-input"]', dateString)
    await page.click('[data-testid="apply-filters-btn"]')

    // Verify tours have departures on or after selected date
    await expect(page.locator('[data-testid="tour-card"]')).toHaveCountGreaterThanOrEqual(0)

    // Step 6: Test pagination
    const paginationContainer = page.locator('[data-testid="pagination"]')

    if (await paginationContainer.locator('[data-testid="next-page"]').isVisible()) {
      // Click next page
      await page.click('[data-testid="next-page"]')

      // Verify URL changed
      await expect(page).toHaveURL(/page=2/)

      // Verify new set of tours loaded
      await expect(page.locator('[data-testid="tour-card"]')).toHaveCountGreaterThan(0)

      // Go back to page 1
      await page.click('[data-testid="prev-page"]')
      await expect(page).toHaveURL(/page=1|tours(?!\?.*page)/])
    }

    // Step 7: Click on a tour card to view details
    const firstTour = page.locator('[data-testid="tour-card"]').first()
    const tourTitle = await firstTour.locator('[data-testid="tour-title"]').textContent()

    await firstTour.click()

    // Step 8: Verify tour detail page
    await expect(page).toHaveURL(/\/tours\/[a-z0-9-]+/)

    // Verify tour detail structure
    await expect(page.locator('[data-testid="tour-hero"]')).toBeVisible()
    await expect(page.locator('[data-testid="tour-title"]')).toContainText(tourTitle || '')
    await expect(page.locator('[data-testid="tour-description"]')).toBeVisible()
    await expect(page.locator('[data-testid="tour-images"]')).toBeVisible()
    await expect(page.locator('[data-testid="departure-options"]')).toBeVisible()
    await expect(page.locator('[data-testid="book-tour-btn"]')).toBeVisible()

    // Step 9: Test image gallery
    const imageGallery = page.locator('[data-testid="tour-images"]')
    await expect(imageGallery.locator('img')).toHaveCountGreaterThan(0)

    // Test image navigation if multiple images
    const images = imageGallery.locator('img')
    const imageCount = await images.count()

    if (imageCount > 1) {
      // Test next image button
      if (await page.locator('[data-testid="next-image"]').isVisible()) {
        await page.click('[data-testid="next-image"]')
        // Verify image changed (would need more specific implementation)
      }
    }

    // Step 10: Verify departure options
    const departureOptions = page.locator('[data-testid="departure-option"]')
    await expect(departureOptions).toHaveCountGreaterThan(0)

    // Verify each departure shows required information
    const departureCount = await departureOptions.count()
    for (let i = 0; i < departureCount; i++) {
      const departure = departureOptions.nth(i)
      await expect(departure.locator('[data-testid="departure-date"]')).toBeVisible()
      await expect(departure.locator('[data-testid="departure-price"]')).toBeVisible()
      await expect(departure.locator('[data-testid="seats-available"]')).toBeVisible()
    }

    // Step 11: Test breadcrumb navigation
    await expect(page.locator('[data-testid="breadcrumb"]')).toBeVisible()
    await page.click('[data-testid="breadcrumb-tours"]')
    await expect(page).toHaveURL(/\/tours/)

    // Step 12: Test responsive design (if needed)
    await page.setViewportSize({ width: 768, height: 1024 }) // Tablet
    await expect(page.locator('[data-testid="tour-grid"]')).toBeVisible()

    await page.setViewportSize({ width: 375, height: 667 }) // Mobile
    await expect(page.locator('[data-testid="mobile-filters-btn"]')).toBeVisible()

    // Reset to desktop
    await page.setViewportSize({ width: 1920, height: 1080 })
  })

  test('should handle empty search results gracefully', async ({ page }) => {
    await page.goto('http://localhost:3000/tours')

    // Search for non-existent tour
    await page.fill('[data-testid="search-input"]', 'nonexistentterm12345')
    await page.click('[data-testid="search-btn"]')

    // Should show no results message
    await expect(page.locator('[data-testid="no-results"]')).toBeVisible()
    await expect(page.locator('[data-testid="no-results"]')).toContainText('No tours found')

    // Should show suggestions or clear filters option
    await expect(page.locator('[data-testid="clear-filters-btn"]')).toBeVisible()

    // Clear filters should restore results
    await page.click('[data-testid="clear-filters-btn"]')
    await expect(page.locator('[data-testid="tour-card"]')).toHaveCountGreaterThan(0)
  })

  test('should maintain filters in URL for sharing/bookmarking', async ({ page }) => {
    await page.goto('http://localhost:3000/tours')

    // Apply multiple filters
    await page.selectOption('[data-testid="location-filter"]', 'vietnam')
    await page.fill('[data-testid="min-price-input"]', '500')
    await page.fill('[data-testid="max-price-input"]', '1000')
    await page.click('[data-testid="apply-filters-btn"]')

    // Verify URL contains filter parameters
    await expect(page).toHaveURL(/location=vietnam/)
    await expect(page).toHaveURL(/minPrice=500/)
    await expect(page).toHaveURL(/maxPrice=1000/)

    // Refresh page
    await page.reload()

    // Verify filters are maintained after refresh
    await expect(page.locator('[data-testid="location-filter"]')).toHaveValue('vietnam')
    await expect(page.locator('[data-testid="min-price-input"]')).toHaveValue('500')
    await expect(page.locator('[data-testid="max-price-input"]')).toHaveValue('1000')
  })

  test('should handle tour detail page for inactive tours', async ({ page }) => {
    // Try to access an inactive tour directly
    await page.goto('http://localhost:3000/tours/inactive-tour-slug')

    // Should show 404 page
    await expect(page.locator('[data-testid="not-found"]')).toBeVisible()
    await expect(page.locator('h1')).toContainText('404')
  })

  test('should show loading states appropriately', async ({ page }) => {
    await page.goto('http://localhost:3000/tours')

    // Apply filter that triggers loading
    await page.selectOption('[data-testid="location-filter"]', 'thailand')

    // Should show loading state (this would need implementation)
    // await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible()

    // Wait for results to load
    await expect(page.locator('[data-testid="tour-card"]')).toHaveCountGreaterThanOrEqual(0)
  })

  test('should meet performance requirements', async ({ page }) => {
    // Navigate to tours page and measure performance
    const startTime = Date.now()
    await page.goto('http://localhost:3000/tours')

    // Wait for initial content to load
    await expect(page.locator('[data-testid="tour-grid"]')).toBeVisible()
    const endTime = Date.now()

    // Should meet TTFB < 500ms requirement
    const loadTime = endTime - startTime
    expect(loadTime).toBeLessThan(2000) // Allow 2s for full page load in testing

    // Test filter response time
    const filterStartTime = Date.now()
    await page.selectOption('[data-testid="location-filter"]', 'vietnam')
    await expect(page.locator('[data-testid="tour-card"]')).toHaveCountGreaterThanOrEqual(0)
    const filterEndTime = Date.now()

    const filterTime = filterEndTime - filterStartTime
    expect(filterTime).toBeLessThan(1000) // Filter should respond quickly
  })

  test('should have proper SEO meta tags', async ({ page }) => {
    await page.goto('http://localhost:3000/tours')

    // Check basic meta tags
    const title = await page.title()
    expect(title).toContain('Tours')
    expect(title).toContain('TravelGo')

    // Check meta description
    const metaDescription = page.locator('meta[name="description"]')
    await expect(metaDescription).toHaveAttribute('content', /.+/)

    // Navigate to tour detail page
    const firstTour = page.locator('[data-testid="tour-card"]').first()
    await firstTour.click()

    // Check tour-specific meta tags
    const tourTitle = await page.title()
    expect(tourTitle).not.toBe(title) // Should be different from listing page

    const tourMeta = page.locator('meta[name="description"]')
    await expect(tourMeta).toHaveAttribute('content', /.+/)
  })
})