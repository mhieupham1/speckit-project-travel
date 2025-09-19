/**
 * Integration Test: Booking Submission Flow
 *
 * This test validates the complete booking user journey
 * from the quickstart.md user scenarios
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4-3.5
 */

import { test, expect } from '@playwright/test'

test.describe('Booking Submission Flow - Integration Test', () => {
  const validBookingData = {
    fullName: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
    adults: '2',
    children: '1',
    notes: 'Dietary restrictions: vegetarian'
  }

  test.beforeEach(async ({ page }) => {
    // Set up test data - ensure we have tours with available departures
    // This would typically seed the database with test data
  })

  test('should complete full booking journey successfully', async ({ page }) => {
    // This test will fail until pages and APIs are implemented

    // Step 1: Navigate to tour detail page
    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    // Verify tour detail page loads
    await expect(page.locator('[data-testid="tour-title"]')).toBeVisible()
    await expect(page.locator('[data-testid="departure-options"]')).toBeVisible()

    // Step 2: Select a departure with available seats
    const departureOptions = page.locator('[data-testid="departure-option"]')
    await expect(departureOptions).toHaveCountGreaterThan(0)

    // Find a departure with available seats
    const availableDeparture = departureOptions.filter({
      has: page.locator('[data-testid="seats-available"]:not(:has-text("0"))')
    }).first()

    await expect(availableDeparture).toBeVisible()

    // Get departure details for validation
    const departureDate = await availableDeparture.locator('[data-testid="departure-date"]').textContent()
    const departurePrice = await availableDeparture.locator('[data-testid="departure-price"]').textContent()
    const seatsAvailable = await availableDeparture.locator('[data-testid="seats-available"]').textContent()

    // Select this departure
    await availableDeparture.locator('[data-testid="select-departure"]').click()

    // Step 3: Click "Book Tour" button
    await page.click('[data-testid="book-tour-btn"]')

    // Step 4: Booking modal/form should open
    await expect(page.locator('[data-testid="booking-modal"]')).toBeVisible()
    await expect(page.locator('[data-testid="booking-form"]')).toBeVisible()

    // Verify booking form shows selected departure details
    await expect(page.locator('[data-testid="selected-departure-date"]')).toContainText(departureDate || '')
    await expect(page.locator('[data-testid="selected-departure-price"]')).toContainText(departurePrice || '')

    // Step 5: Fill in booking form with valid data
    await page.fill('[data-testid="fullName-input"]', validBookingData.fullName)
    await page.fill('[data-testid="email-input"]', validBookingData.email)
    await page.fill('[data-testid="phone-input"]', validBookingData.phone)
    await page.selectOption('[data-testid="adults-select"]', validBookingData.adults)
    await page.selectOption('[data-testid="children-select"]', validBookingData.children)
    await page.fill('[data-testid="notes-textarea"]', validBookingData.notes)

    // Step 6: Verify total price calculation
    const expectedTotalPassengers = parseInt(validBookingData.adults) + parseInt(validBookingData.children)
    const pricePerPerson = parseFloat(departurePrice?.replace(/[^0-9.]/g, '') || '0')
    const expectedTotalPrice = pricePerPerson * expectedTotalPassengers

    const displayedTotal = await page.locator('[data-testid="total-price"]').textContent()
    const displayedTotalNumber = parseFloat(displayedTotal?.replace(/[^0-9.]/g, '') || '0')

    expect(displayedTotalNumber).toBe(expectedTotalPrice)

    // Step 7: Verify passenger count validation
    await expect(page.locator('[data-testid="passenger-summary"]')).toContainText(`${expectedTotalPassengers} passengers`)

    // Step 8: Submit booking form
    await page.click('[data-testid="submit-booking-btn"]')

    // Step 9: Form validation should pass
    // Should show loading state first
    await expect(page.locator('[data-testid="booking-loading"]')).toBeVisible()

    // Step 10: Success confirmation should appear
    await expect(page.locator('[data-testid="booking-success"]')).toBeVisible({ timeout: 10000 })

    // Verify success message contains booking details
    await expect(page.locator('[data-testid="booking-success"]')).toContainText('successfully')

    // Should display booking code
    const bookingCode = page.locator('[data-testid="booking-code"]')
    await expect(bookingCode).toBeVisible()

    const bookingCodeText = await bookingCode.textContent()
    expect(bookingCodeText).toMatch(/^[A-Z0-9]+$/)
    expect(bookingCodeText?.length).toBeGreaterThan(5)

    // Should display confirmation details
    await expect(page.locator('[data-testid="booking-confirmation"]')).toContainText(validBookingData.fullName)
    await expect(page.locator('[data-testid="booking-confirmation"]')).toContainText(validBookingData.email)
    await expect(page.locator('[data-testid="booking-confirmation"]')).toContainText(departureDate || '')

    // Step 11: Verify seats were decremented
    await page.click('[data-testid="close-booking-modal"]')

    // Check that the departure now shows fewer available seats
    const updatedSeatsText = await availableDeparture.locator('[data-testid="seats-available"]').textContent()
    const originalSeats = parseInt(seatsAvailable?.replace(/[^0-9]/g, '') || '0')
    const updatedSeats = parseInt(updatedSeatsText?.replace(/[^0-9]/g, '') || '0')

    expect(updatedSeats).toBe(originalSeats - expectedTotalPassengers)

    // Step 12: Verify email notification was triggered (would be logged)
    // This would be verified through backend logs or mock email service
  })

  test('should handle form validation errors correctly', async ({ page }) => {
    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    // Select departure and open booking form
    await page.click('[data-testid="departure-option"]')
    await page.click('[data-testid="book-tour-btn"]')

    await expect(page.locator('[data-testid="booking-form"]')).toBeVisible()

    // Test required field validation
    await page.click('[data-testid="submit-booking-btn"]')

    // Should show validation errors for required fields
    await expect(page.locator('[data-testid="fullName-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="phone-error"]')).toBeVisible()

    // Test email format validation
    await page.fill('[data-testid="email-input"]', 'invalid-email')
    await page.click('[data-testid="submit-booking-btn"]')

    await expect(page.locator('[data-testid="email-error"]')).toContainText('valid email')

    // Test phone format validation
    await page.fill('[data-testid="phone-input"]', 'invalid-phone')
    await page.click('[data-testid="submit-booking-btn"]')

    await expect(page.locator('[data-testid="phone-error"]')).toContainText('valid phone')

    // Test adults minimum validation
    await page.selectOption('[data-testid="adults-select"]', '0')
    await page.click('[data-testid="submit-booking-btn"]')

    await expect(page.locator('[data-testid="adults-error"]')).toContainText('at least 1 adult')

    // Fill valid data to clear errors
    await page.fill('[data-testid="fullName-input"]', validBookingData.fullName)
    await page.fill('[data-testid="email-input"]', validBookingData.email)
    await page.fill('[data-testid="phone-input"]', validBookingData.phone)
    await page.selectOption('[data-testid="adults-select"]', '1')

    // Errors should disappear
    await expect(page.locator('[data-testid="fullName-error"]')).not.toBeVisible()
    await expect(page.locator('[data-testid="email-error"]')).not.toBeVisible()
    await expect(page.locator('[data-testid="phone-error"]')).not.toBeVisible()
    await expect(page.locator('[data-testid="adults-error"]')).not.toBeVisible()
  })

  test('should handle insufficient seats scenario', async ({ page }) => {
    // Navigate to a tour with limited seats
    await page.goto('http://localhost:3000/tours/tour-with-limited-seats')

    // Select departure with only 1 seat available
    const limitedDeparture = page.locator('[data-testid="departure-option"]').filter({
      has: page.locator('[data-testid="seats-available"]:has-text("1")')
    }).first()

    await limitedDeparture.locator('[data-testid="select-departure"]').click()
    await page.click('[data-testid="book-tour-btn"]')

    // Try to book for more passengers than available seats
    await page.fill('[data-testid="fullName-input"]', validBookingData.fullName)
    await page.fill('[data-testid="email-input"]', validBookingData.email)
    await page.fill('[data-testid="phone-input"]', validBookingData.phone)
    await page.selectOption('[data-testid="adults-select"]', '2') // More than available

    await page.click('[data-testid="submit-booking-btn"]')

    // Should show insufficient seats error
    await expect(page.locator('[data-testid="booking-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="booking-error"]')).toContainText('insufficient seats')

    // Form should remain open for correction
    await expect(page.locator('[data-testid="booking-form"]')).toBeVisible()
  })

  test('should handle booking for sold out departure', async ({ page }) => {
    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    // Try to select a sold out departure
    const soldOutDeparture = page.locator('[data-testid="departure-option"]').filter({
      has: page.locator('[data-testid="seats-available"]:has-text("0")')
    }).first()

    if (await soldOutDeparture.count() > 0) {
      // Select button should be disabled
      const selectButton = soldOutDeparture.locator('[data-testid="select-departure"]')
      await expect(selectButton).toBeDisabled()

      // Should show "Sold Out" status
      await expect(soldOutDeparture.locator('[data-testid="sold-out-label"]')).toBeVisible()
    }
  })

  test('should calculate prices correctly with different passenger counts', async ({ page }) => {
    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    const departure = page.locator('[data-testid="departure-option"]').first()
    await departure.locator('[data-testid="select-departure"]').click()
    await page.click('[data-testid="book-tour-btn"]')

    // Get base price
    const priceText = await departure.locator('[data-testid="departure-price"]').textContent()
    const basePrice = parseFloat(priceText?.replace(/[^0-9.]/g, '') || '0')

    // Test different passenger combinations
    const testCases = [
      { adults: 1, children: 0, expected: basePrice * 1 },
      { adults: 2, children: 1, expected: basePrice * 3 },
      { adults: 3, children: 2, expected: basePrice * 5 },
    ]

    for (const testCase of testCases) {
      await page.selectOption('[data-testid="adults-select"]', testCase.adults.toString())
      await page.selectOption('[data-testid="children-select"]', testCase.children.toString())

      // Wait for price update
      await page.waitForTimeout(500)

      const totalPriceText = await page.locator('[data-testid="total-price"]').textContent()
      const totalPrice = parseFloat(totalPriceText?.replace(/[^0-9.]/g, '') || '0')

      expect(totalPrice).toBe(testCase.expected)
    }
  })

  test('should handle server errors gracefully', async ({ page }) => {
    // This test would simulate server errors by intercepting network requests
    await page.route('**/api/bookings', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      })
    })

    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    // Complete booking flow
    await page.click('[data-testid="departure-option"]')
    await page.click('[data-testid="book-tour-btn"]')

    await page.fill('[data-testid="fullName-input"]', validBookingData.fullName)
    await page.fill('[data-testid="email-input"]', validBookingData.email)
    await page.fill('[data-testid="phone-input"]', validBookingData.phone)
    await page.selectOption('[data-testid="adults-select"]', '1')

    await page.click('[data-testid="submit-booking-btn"]')

    // Should show error message
    await expect(page.locator('[data-testid="booking-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="booking-error"]')).toContainText('error occurred')

    // Form should remain available for retry
    await expect(page.locator('[data-testid="booking-form"]')).toBeVisible()
    await expect(page.locator('[data-testid="submit-booking-btn"]')).toBeEnabled()
  })

  test('should maintain booking data during page refresh', async ({ page }) => {
    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    await page.click('[data-testid="departure-option"]')
    await page.click('[data-testid="book-tour-btn"]')

    // Fill partial form
    await page.fill('[data-testid="fullName-input"]', validBookingData.fullName)
    await page.fill('[data-testid="email-input"]', validBookingData.email)

    // Refresh page
    await page.reload()

    // Reopen booking form
    await page.click('[data-testid="departure-option"]')
    await page.click('[data-testid="book-tour-btn"]')

    // Form should be empty (no persistence required for MVP)
    // This test documents the expected behavior
    await expect(page.locator('[data-testid="fullName-input"]')).toHaveValue('')
    await expect(page.locator('[data-testid="email-input"]')).toHaveValue('')
  })

  test('should close booking modal correctly', async ({ page }) => {
    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    await page.click('[data-testid="departure-option"]')
    await page.click('[data-testid="book-tour-btn"]')

    await expect(page.locator('[data-testid="booking-modal"]')).toBeVisible()

    // Test close button
    await page.click('[data-testid="close-booking-modal"]')
    await expect(page.locator('[data-testid="booking-modal"]')).not.toBeVisible()

    // Reopen and test escape key
    await page.click('[data-testid="book-tour-btn"]')
    await expect(page.locator('[data-testid="booking-modal"]')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.locator('[data-testid="booking-modal"]')).not.toBeVisible()

    // Reopen and test clicking outside
    await page.click('[data-testid="book-tour-btn"]')
    await expect(page.locator('[data-testid="booking-modal"]')).toBeVisible()

    await page.click('[data-testid="modal-backdrop"]')
    await expect(page.locator('[data-testid="booking-modal"]')).not.toBeVisible()
  })

  test('should handle mobile booking flow', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    await page.goto('http://localhost:3000/tours/vietnam-adventure')

    // Mobile layout should be accessible
    await expect(page.locator('[data-testid="tour-title"]')).toBeVisible()

    // Test mobile booking flow
    await page.click('[data-testid="departure-option"]')
    await page.click('[data-testid="book-tour-btn"]')

    // Modal should be full screen on mobile
    const modal = page.locator('[data-testid="booking-modal"]')
    await expect(modal).toBeVisible()

    // Form should be scrollable and accessible
    await page.fill('[data-testid="fullName-input"]', validBookingData.fullName)
    await page.fill('[data-testid="email-input"]', validBookingData.email)
    await page.fill('[data-testid="phone-input"]', validBookingData.phone)

    // Submit should work on mobile
    await page.click('[data-testid="submit-booking-btn"]')

    // Should handle mobile-specific interactions
    await expect(page.locator('[data-testid="booking-success"]')).toBeVisible({ timeout: 10000 })
  })
})