import { test as base, expect } from '@playwright/test';

/**
 * Every test starts from fresh sample data, and fails if the browser console
 * reports an error (spec RUN-5).
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page, request }, use) => {
      // No reset means each test would see the last one's changes, so a missing one fails the test.
      const reset = await request.post('/api/test/reset');
      expect(reset.ok(), `reset the test database (got ${reset.status()})`).toBeTruthy();
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));
      await use(errors);
      expect(errors, 'browser console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
