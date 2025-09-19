/**
 * Integration Test: Admin Tour Management Flow
 *
 * This test validates the complete admin tour management user journey
 * from the quickstart.md user scenarios
 *
 * IMPORTANT: This test MUST FAIL initially (TDD approach)
 * Implementation will be created in Phase 3.4-3.5
 */

import { test, expect } from '@playwright/test'

test.describe('Admin Tour Management Flow - Integration Test', () => {
  const adminCredentials = {
    email: 'admin@travelgo.com',
    password: 'admin123'
  }

  const newTourData = {
    slug: 'test-admin-tour',
    title: 'Test Admin Tour',
    summary: 'A test tour created through admin interface',
    description: `# Test Admin Tour

## Overview
This is a test tour created through the admin interface for testing purposes.

## Highlights
- Test location 1
- Test location 2
- Test activity

## Inclusions
- Test inclusion 1
- Test inclusion 2`,
    basePrice: '799.99',
    durationDays: '5',
    locations: ['vietnam', 'thailand']
  }

  test.beforeEach(async ({ page }) => {
    // Set up test data - ensure admin user exists and test data is available
  })

  test('should complete full admin tour management journey', async ({ page }) => {
    // This test will fail until admin pages and APIs are implemented

    // Step 1: Navigate to admin login page
    await page.goto('http://localhost:3000/admin/login')

    // Verify login page structure
    await expect(page.locator('[data-testid="admin-login-form"]')).toBeVisible()
    await expect(page.locator('[data-testid="email-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="password-input"]')).toBeVisible()
    await expect(page.locator('[data-testid="login-btn"]')).toBeVisible()

    // Step 2: Login with admin credentials
    await page.fill('[data-testid="email-input"]', adminCredentials.email)
    await page.fill('[data-testid="password-input"]', adminCredentials.password)
    await page.click('[data-testid="login-btn"]')

    // Should redirect to admin dashboard
    await expect(page).toHaveURL(/\/admin\/tours/)

    // Step 3: Verify admin dashboard/tours page
    await expect(page.locator('[data-testid="admin-header"]')).toBeVisible()
    await expect(page.locator('[data-testid="admin-nav"]')).toBeVisible()
    await expect(page.locator('[data-testid="tours-table"]')).toBeVisible()
    await expect(page.locator('[data-testid="create-tour-btn"]')).toBeVisible()

    // Verify admin can see both active and inactive tours
    await expect(page.locator('[data-testid="tour-row"]')).toHaveCountGreaterThan(0)

    // Step 4: Test tour filtering by status
    // Filter active tours only
    await page.selectOption('[data-testid="status-filter"]', 'active')
    const activeTours = page.locator('[data-testid="tour-row"][data-status="active"]')
    await expect(activeTours).toHaveCountGreaterThan(0)

    // Filter inactive tours
    await page.selectOption('[data-testid="status-filter"]', 'inactive')
    const inactiveTours = page.locator('[data-testid="tour-row"][data-status="inactive"]')

    // Reset to all tours
    await page.selectOption('[data-testid="status-filter"]', 'all')

    // Step 5: Create new tour
    await page.click('[data-testid="create-tour-btn"]')

    // Should navigate to tour creation page
    await expect(page).toHaveURL(/\/admin\/tours\/create/)
    await expect(page.locator('[data-testid="tour-form"]')).toBeVisible()

    // Fill out tour creation form
    await page.fill('[data-testid="slug-input"]', newTourData.slug)
    await page.fill('[data-testid="title-input"]', newTourData.title)
    await page.fill('[data-testid="summary-input"]', newTourData.summary)
    await page.fill('[data-testid="description-textarea"]', newTourData.description)
    await page.fill('[data-testid="basePrice-input"]', newTourData.basePrice)
    await page.fill('[data-testid="durationDays-input"]', newTourData.durationDays)

    // Select locations
    for (const location of newTourData.locations) {
      await page.check(`[data-testid="location-checkbox"][value="${location}"]`)
    }

    // Set tour as active
    await page.check('[data-testid="isActive-checkbox"]')

    // Submit form
    await page.click('[data-testid="save-tour-btn"]')

    // Should redirect to tour detail page or tours list
    await expect(page).toHaveURL(/\/admin\/tours/)

    // Verify tour was created successfully
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
    await expect(page.locator('[data-testid="success-message"]')).toContainText('Tour created')

    // Step 6: Find and edit the created tour
    const newTourRow = page.locator(`[data-testid="tour-row"][data-slug="${newTourData.slug}"]`)
    await expect(newTourRow).toBeVisible()

    // Click edit button
    await newTourRow.locator('[data-testid="edit-tour-btn"]').click()

    // Should navigate to edit page
    await expect(page).toHaveURL(new RegExp(`/admin/tours/[^/]+/edit`))

    // Verify form is populated with existing data
    await expect(page.locator('[data-testid="title-input"]')).toHaveValue(newTourData.title)
    await expect(page.locator('[data-testid="summary-input"]')).toHaveValue(newTourData.summary)

    // Step 7: Update tour details
    const updatedTitle = 'Updated Test Admin Tour'
    await page.fill('[data-testid="title-input"]', updatedTitle)

    // Update description
    const updatedDescription = newTourData.description + '\n\n## Updated Section\nThis section was added during testing.'
    await page.fill('[data-testid="description-textarea"]', updatedDescription)

    // Save changes
    await page.click('[data-testid="save-tour-btn"]')

    // Verify update success
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
    await expect(page.locator('[data-testid="success-message"]')).toContainText('updated')

    // Step 8: Test image upload functionality
    await page.click('[data-testid="manage-images-btn"]')

    // Should open image management interface
    await expect(page.locator('[data-testid="image-upload-section"]')).toBeVisible()

    // Test image upload (mock file)
    const fileInput = page.locator('[data-testid="image-file-input"]')

    // Create a mock image file
    const buffer = Buffer.from('fake-image-data')
    await fileInput.setInputFiles({
      name: 'test-image.jpg',
      mimeType: 'image/jpeg',
      buffer: buffer
    })

    // Fill image details
    await page.fill('[data-testid="image-alt-input"]', 'Beautiful test landscape')
    await page.fill('[data-testid="image-order-input"]', '0')

    // Upload image
    await page.click('[data-testid="upload-image-btn"]')

    // Verify upload success
    await expect(page.locator('[data-testid="image-upload-success"]')).toBeVisible()

    // Should see uploaded image in list
    await expect(page.locator('[data-testid="uploaded-image"]')).toHaveCountGreaterThan(0)

    // Step 9: Test departure management
    await page.click('[data-testid="manage-departures-btn"]')

    // Should show departures section
    await expect(page.locator('[data-testid="departures-section"]')).toBeVisible()

    // Add new departure
    await page.click('[data-testid="add-departure-btn"]')

    // Fill departure form
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 60)
    const dateString = futureDate.toISOString().split('T')[0]

    await page.fill('[data-testid="departure-date-input"]', dateString)
    await page.fill('[data-testid="seats-total-input"]', '20')
    await page.fill('[data-testid="price-override-input"]', '899.99')

    // Save departure
    await page.click('[data-testid="save-departure-btn"]')

    // Verify departure was added
    await expect(page.locator('[data-testid="departure-row"]')).toHaveCountGreaterThan(0)
    await expect(page.locator(`[data-testid="departure-row"][data-date="${dateString}"]`)).toBeVisible()

    // Step 10: Test tour visibility toggle
    await page.click('[data-testid="toggle-visibility-btn"]')

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible()
    await page.click('[data-testid="confirm-toggle-btn"]')

    // Verify visibility was toggled
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()

    // Step 11: Test bulk actions (if multiple tours selected)
    await page.goto('http://localhost:3000/admin/tours')

    // Select multiple tours
    await page.check('[data-testid="tour-checkbox"]:nth-child(1)')
    await page.check('[data-testid="tour-checkbox"]:nth-child(2)')

    // Bulk actions should become available
    await expect(page.locator('[data-testid="bulk-actions"]')).toBeVisible()

    // Test bulk status change
    await page.selectOption('[data-testid="bulk-action-select"]', 'activate')
    await page.click('[data-testid="apply-bulk-action-btn"]')

    // Should show confirmation and success
    await expect(page.locator('[data-testid="confirm-dialog"]')).toBeVisible()
    await page.click('[data-testid="confirm-bulk-action-btn"]')

    // Step 12: Test audit log viewing
    await page.click('[data-testid="view-audit-log-btn"]')

    // Should show audit log
    await expect(page.locator('[data-testid="audit-log"]')).toBeVisible()

    // Verify recent actions are logged
    await expect(page.locator('[data-testid="audit-entry"]')).toHaveCountGreaterThan(0)

    // Recent tour creation should be in log
    const auditEntries = page.locator('[data-testid="audit-entry"]')
    await expect(auditEntries.first()).toContainText('CREATE_TOUR')

    // Step 13: Test bookings view for tour
    await page.goto('http://localhost:3000/admin/tours')
    await newTourRow.locator('[data-testid="view-bookings-btn"]').click()

    // Should show bookings for this tour
    await expect(page.locator('[data-testid="bookings-table"]')).toBeVisible()

    // Step 14: Test tour deletion (with confirmation)
    await page.goto('http://localhost:3000/admin/tours')
    await newTourRow.locator('[data-testid="delete-tour-btn"]').click()

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="delete-confirm-dialog"]')).toBeVisible()
    await expect(page.locator('[data-testid="delete-warning"]')).toContainText('permanent')

    // Type tour title to confirm
    await page.fill('[data-testid="delete-confirm-input"]', updatedTitle)
    await page.click('[data-testid="confirm-delete-btn"]')

    // Verify deletion success
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
    await expect(page.locator('[data-testid="success-message"]')).toContainText('deleted')

    // Tour should no longer appear in list
    await expect(page.locator(`[data-testid="tour-row"][data-slug="${newTourData.slug}"]`)).not.toBeVisible()

    // Step 15: Test logout
    await page.click('[data-testid="admin-user-menu"]')
    await page.click('[data-testid="logout-btn"]')

    // Should redirect to login page
    await expect(page).toHaveURL(/\/admin\/login/)
    await expect(page.locator('[data-testid="admin-login-form"]')).toBeVisible()
  })

  test('should handle unauthorized access properly', async ({ page }) => {
    // Try to access admin area without login
    await page.goto('http://localhost:3000/admin/tours')

    // Should redirect to login page
    await expect(page).toHaveURL(/\/admin\/login/)
    await expect(page.locator('[data-testid="login-required-message"]')).toBeVisible()
  })

  test('should handle invalid login credentials', async ({ page }) => {
    await page.goto('http://localhost:3000/admin/login')

    // Try invalid credentials
    await page.fill('[data-testid="email-input"]', 'invalid@email.com')
    await page.fill('[data-testid="password-input"]', 'wrongpassword')
    await page.click('[data-testid="login-btn"]')

    // Should show error message
    await expect(page.locator('[data-testid="login-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="login-error"]')).toContainText('Invalid credentials')

    // Should remain on login page
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should validate tour form properly', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:3000/admin/login')
    await page.fill('[data-testid="email-input"]', adminCredentials.email)
    await page.fill('[data-testid="password-input"]', adminCredentials.password)
    await page.click('[data-testid="login-btn"]')

    // Go to create tour
    await page.click('[data-testid="create-tour-btn"]')

    // Submit empty form
    await page.click('[data-testid="save-tour-btn"]')

    // Should show validation errors
    await expect(page.locator('[data-testid="slug-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="title-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="summary-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="description-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="basePrice-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="durationDays-error"]')).toBeVisible()

    // Test slug validation
    await page.fill('[data-testid="slug-input"]', 'Invalid Slug!')
    await page.click('[data-testid="save-tour-btn"]')
    await expect(page.locator('[data-testid="slug-error"]')).toContainText('URL-safe')

    // Test price validation
    await page.fill('[data-testid="basePrice-input"]', '-100')
    await page.click('[data-testid="save-tour-btn"]')
    await expect(page.locator('[data-testid="basePrice-error"]')).toContainText('positive')

    // Test duration validation
    await page.fill('[data-testid="durationDays-input"]', '0')
    await page.click('[data-testid="save-tour-btn"]')
    await expect(page.locator('[data-testid="durationDays-error"]')).toContainText('at least 1')
  })

  test('should handle image upload validation', async ({ page }) => {
    // Login and navigate to tour with existing images
    await page.goto('http://localhost:3000/admin/login')
    await page.fill('[data-testid="email-input"]', adminCredentials.email)
    await page.fill('[data-testid="password-input"]', adminCredentials.password)
    await page.click('[data-testid="login-btn"]')

    // Navigate to existing tour
    const tourRow = page.locator('[data-testid="tour-row"]').first()
    await tourRow.locator('[data-testid="edit-tour-btn"]').click()

    await page.click('[data-testid="manage-images-btn"]')

    // Test invalid file type
    const invalidFile = {
      name: 'document.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('fake-pdf-data')
    }

    await page.locator('[data-testid="image-file-input"]').setInputFiles(invalidFile)
    await page.click('[data-testid="upload-image-btn"]')

    await expect(page.locator('[data-testid="upload-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="upload-error"]')).toContainText('image file')

    // Test missing alt text
    const validImage = {
      name: 'test.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('fake-image-data')
    }

    await page.locator('[data-testid="image-file-input"]').setInputFiles(validImage)
    await page.fill('[data-testid="image-alt-input"]', '') // Empty alt text
    await page.click('[data-testid="upload-image-btn"]')

    await expect(page.locator('[data-testid="alt-text-error"]')).toBeVisible()
  })

  test('should handle departure management validation', async ({ page }) => {
    // Login and navigate to tour
    await page.goto('http://localhost:3000/admin/login')
    await page.fill('[data-testid="email-input"]', adminCredentials.email)
    await page.fill('[data-testid="password-input"]', adminCredentials.password)
    await page.click('[data-testid="login-btn"]')

    const tourRow = page.locator('[data-testid="tour-row"]').first()
    await tourRow.locator('[data-testid="edit-tour-btn"]').click()

    await page.click('[data-testid="manage-departures-btn"]')
    await page.click('[data-testid="add-departure-btn"]')

    // Test past date validation
    const pastDate = new Date()
    pastDate.setDate(pastDate.getDate() - 1)
    const pastDateString = pastDate.toISOString().split('T')[0]

    await page.fill('[data-testid="departure-date-input"]', pastDateString)
    await page.click('[data-testid="save-departure-btn"]')

    await expect(page.locator('[data-testid="date-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="date-error"]')).toContainText('future')

    // Test invalid seats
    await page.fill('[data-testid="seats-total-input"]', '0')
    await page.click('[data-testid="save-departure-btn"]')

    await expect(page.locator('[data-testid="seats-error"]')).toBeVisible()
    await expect(page.locator('[data-testid="seats-error"]')).toContainText('at least 1')
  })

  test('should maintain admin session correctly', async ({ page }) => {
    // Login
    await page.goto('http://localhost:3000/admin/login')
    await page.fill('[data-testid="email-input"]', adminCredentials.email)
    await page.fill('[data-testid="password-input"]', adminCredentials.password)
    await page.click('[data-testid="login-btn"]')

    // Navigate away and back
    await page.goto('http://localhost:3000')
    await page.goto('http://localhost:3000/admin/tours')

    // Should still be logged in
    await expect(page.locator('[data-testid="admin-header"]')).toBeVisible()

    // Refresh page
    await page.reload()

    // Should maintain session
    await expect(page.locator('[data-testid="admin-header"]')).toBeVisible()
  })

  test('should handle concurrent admin actions', async ({ browser }) => {
    // Create two browser contexts for concurrent admin users
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()

    const page1 = await context1.newPage()
    const page2 = await context2.newPage()

    // Both users login
    for (const page of [page1, page2]) {
      await page.goto('http://localhost:3000/admin/login')
      await page.fill('[data-testid="email-input"]', adminCredentials.email)
      await page.fill('[data-testid="password-input"]', adminCredentials.password)
      await page.click('[data-testid="login-btn"]')
    }

    // User 1 starts editing a tour
    const tourRow1 = page1.locator('[data-testid="tour-row"]').first()
    await tourRow1.locator('[data-testid="edit-tour-btn"]').click()

    // User 2 tries to edit the same tour
    const tourRow2 = page2.locator('[data-testid="tour-row"]').first()
    await tourRow2.locator('[data-testid="edit-tour-btn"]').click()

    // System should handle concurrent editing appropriately
    // This could show a warning or use optimistic locking
    // Implementation details depend on requirements

    await context1.close()
    await context2.close()
  })
})