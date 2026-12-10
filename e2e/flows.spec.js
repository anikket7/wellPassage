import { test, expect } from '@playwright/test';
import { execSync } from 'node:child_process';

test.describe('WellPassage 3 Core E2E Flows', () => {
  test.beforeAll(() => {
    execSync('node server/scripts/seed.js', {
      env: {
        ...process.env,
        NODE_ENV: 'development',
        MONGO_URI: 'mongodb://127.0.0.1:27017/sehatsetu_e2e',
        REDIS_URL: 'memory',
        LLM_PROVIDER: 'mock',
        PAYMENT_PROVIDER: 'mock',
      },
      stdio: 'inherit',
    });
  });

  test('Flow 1: Patient logs in, navigates records, searches specialist, books & pays', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('rajesh@sehatsetu.demo');
    await page.getByLabel(/password/i).fill('DemoPass123');
    await page.getByRole('button', { name: /log in/i }).click();

    await expect(page.getByText(/patient portal/i)).toBeVisible({ timeout: 15000 });
    await page.getByRole('link', { name: 'Records', exact: true }).first().click();
    await expect(page.getByText(/District Lab HbA1c/i)).toBeVisible();

    await page.getByRole('link', { name: 'Find Doctors', exact: true }).first().click();
    await expect(page.getByText(/Dr\. Meera Nair/i).first()).toBeVisible();

    await page.getByRole('link', { name: 'Book', exact: true }).first().click();
    await expect(page.getByText(/1\. choose an appointment slot/i)).toBeVisible();

    // Pick tomorrow to guarantee future slots
    const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    await page.getByLabel(/select consultation date/i).fill(tomorrow);
    const slotBtn = page.locator('button[aria-pressed="false"]').first();
    await slotBtn.waitFor({ state: 'visible' });
    await slotBtn.click();

    await page.getByRole('button', { name: /next: consultation details/i }).click();
    await page.getByLabel(/primary reason/i).fill('E2E Cardiac checkup and HbA1c review');
    await page.getByRole('button', { name: /next: record sharing consent/i }).click();
    await page.getByRole('button', { name: /next: review & pay/i }).click();
    await page.getByRole('button', { name: /pay .* & book/i }).click();

    await expect(page.getByText(/consultation booked!/i)).toBeVisible({ timeout: 15000 });
  });

  test('Flow 2: Doctor confirms paid appointment, views cited AI brief & asks Q&A', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('meera.cardio@sehatsetu.demo');
    await page.getByLabel(/password/i).fill('DemoPass123');
    await page.getByRole('button', { name: /log in/i }).click();

    await expect(page.getByText(/doctor portal/i)).toBeVisible({ timeout: 15000 });

    // Confirm pending request if present
    const confirmBtn = page.getByRole('button', { name: 'Confirm', exact: true }).first();
    if (await confirmBtn.isVisible()) {
      await confirmBtn.click();
    }

    await page.getByRole('link', { name: 'Appointments', exact: true }).click();
    await page.getByRole('link', { name: /patient brief/i }).first().click();

    await expect(
      page.getByText(/ai-assisted summary\. verify against source documents\./i)
    ).toBeVisible({ timeout: 15000 });

    await page.getByPlaceholder(/ask about labs/i).fill('What is HbA1c?');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.getByText(/\[chunk:/i).first()).toBeVisible({ timeout: 10000 });
  });

  test('Flow 3: Doctor registers as pending and Admin verifies doctor in queue', async ({ page }) => {
    const docEmail = `e2edoc.${Date.now()}@example.com`;
    await page.goto('/register');
    await page.getByRole('button', { name: /i am a doctor/i }).click();
    await page.getByLabel(/full name/i).fill('Dr. E2E Pending');
    await page.getByLabel(/email address/i).fill(docEmail);
    await page.getByLabel(/password/i).fill('Password123');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(/verification status:/i)).toBeVisible({ timeout: 15000 });

    // Log out and log in as Admin
    await page.getByRole('button', { name: /dr\. e2e pending/i }).click();
    await page.getByText(/log out/i).click();

    await page.getByLabel(/email address/i).fill('admin@sehatsetu.demo');
    await page.getByLabel(/password/i).fill('DemoPass123');
    await page.getByRole('button', { name: /log in/i }).click();

    await expect(page.getByText(/admin portal/i)).toBeVisible({ timeout: 15000 });
    await page.getByRole('link', { name: 'Doctor Queue', exact: true }).click();

    await expect(page.getByText(/Dr\. E2E Pending/i)).toBeVisible();
    await page.getByRole('button', { name: 'Approve', exact: true }).first().click();
    await expect(page.getByText(/Dr\. E2E Pending/i)).toHaveCount(0);
  });
});
