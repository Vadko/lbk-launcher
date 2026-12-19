import type { Page } from '@playwright/test';

// The size comes from aria-setsize (only rows on screen render), in one call: getAttribute() would wait for a row a search removed after count()
export function gameListSize(page: Page): Promise<number> {
  return page
    .locator('[role="listitem"][aria-setsize]')
    .evaluateAll((rows) => Number(rows[0]?.getAttribute('aria-setsize') ?? 0));
}
