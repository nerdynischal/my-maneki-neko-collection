import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import catalog from '../../src/data/products.json' with { type: 'json' }

const STORAGE = 'maneki-neko-collection'
const first = catalog.products[0]!
const second = catalog.products[1]!

test.beforeEach(async ({ context }) => {
  // Browser checks exercise the app independently of the third-party image CDN.
  await context.route('https://**/*', (route) => {
    if (route.request().resourceType() === 'image')
      return route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><rect width="1200" height="1200" fill="#f1eee7"/></svg>',
      })
    return route.continue()
  })
})

test('migrates legacy choices, counts catalog IDs, switches statuses, and persists after reload', async ({
  page,
}) => {
  await page.addInitScript(
    ({ id }) => {
      if (!localStorage.getItem('maneki-neko-collection')) {
        localStorage.setItem(
          'maneki-neko-owned-products',
          JSON.stringify([id, 999]),
        )
        localStorage.setItem(
          'maneki-neko-next-to-buy-products',
          JSON.stringify([id]),
        )
      }
    },
    { id: first.id },
  )
  await page.goto('./')
  await expect(page.locator('.collection-summary')).toHaveText(
    /1 owned.*0 next to buy/s,
  )
  await expect(page.getByText('1 saved figure is no longer')).toBeVisible()
  const card = page
    .getByRole('article')
    .filter({
      has: page.getByRole('heading', { name: first.title, exact: true }),
    })
  await card.getByRole('button', { name: 'Buy next', exact: true }).click()
  await expect(
    card.getByRole('button', { name: 'Owned', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false')
  await expect(
    card.getByRole('button', { name: 'Buy next', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.locator('.collection-summary')).toHaveText(
    /0 owned.*1 next to buy/s,
  )
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    STORAGE,
  )
  expect(saved.ownedProductIds).toEqual([999])
  expect(saved.nextToBuyProductIds).toEqual([first.id])
})

test('dialog traps focus, closes with Escape and restores the opener', async ({
  page,
}) => {
  await page.goto('./')
  const opener = page
    .getByRole('button', { name: 'Read more', exact: true })
    .first()
  await opener.click()
  const dialog = page.getByRole('dialog')
  const close = dialog.getByRole('button', { name: 'Close description' })
  await expect(dialog).toBeVisible()
  await expect(close).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(close).toBeFocused()
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})

test('blocked storage keeps the app usable and offers retry', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Blocked', 'QuotaExceededError')
    }
  })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
  await page.getByRole('button', { name: 'Owned', exact: true }).first().click()
  await expect(page.getByRole('alert')).toContainText('only saved in this tab')
  await expect(page.locator('.collection-summary')).toHaveText(/1 owned/)
  await expect(page.getByRole('button', { name: 'Retry saving' })).toBeVisible()
  expect(errors).toEqual([])
})

test('two tabs synchronize without writing stale state back', async ({
  page,
  context,
}) => {
  await page.goto('./')
  const other = await context.newPage()
  await other.goto('./')
  await page.getByRole('button', { name: 'Owned', exact: true }).first().click()
  await expect(other.locator('.collection-summary')).toHaveText(/1 owned/)
  await other
    .getByRole('article')
    .filter({
      has: other.getByRole('heading', { name: second.title, exact: true }),
    })
    .getByRole('button', { name: 'Buy next', exact: true })
    .click()
  await expect(page.locator('.collection-summary')).toHaveText(
    /1 owned.*1 next to buy/s,
  )
  await page.reload()
  await expect(page.locator('.collection-summary')).toHaveText(
    /1 owned.*1 next to buy/s,
  )
})

for (const width of [320, 768, 1024, 1440]) {
  test(`responsive layout and accessibility at ${width}px`, async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width, height: 900 })
    await page.goto('./')
    await expect(
      page.getByRole('heading', { name: 'Maneki Neko Catalog' }),
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(results.violations).toEqual([])
    await page
      .getByRole('button', { name: 'Read more', exact: true })
      .first()
      .click()
    const modalResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(modalResults.violations).toEqual([])
    expect(errors).toEqual([])
  })
}

test('carousel exposes only the active image and respects reduced motion', async ({
  page,
}) => {
  await page.goto('./')
  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('group', { name: /Images for/ }) })
    .first()
  await expect(card.getByRole('img')).toHaveCount(1)
  const dots = card.getByRole('button', { name: /Show image/ })
  await dots.nth(1).click()
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect(card.getByRole('img')).toHaveCount(1)
  await expect(card.locator('.carousel-track')).toHaveCSS(
    'transition-duration',
    '0s',
  )
})

test('source ID changes migrate owned choices to their replacement figure', async ({
  page,
}) => {
  const replacement = catalog.products.find(
    (product) => 'previousIds' in product && product.previousIds?.length,
  )
  expect(replacement).toBeTruthy()
  await page.addInitScript(
    ({ id }) => {
      localStorage.setItem('maneki-neko-owned-products', JSON.stringify([id]))
    },
    { id: replacement!.previousIds![0] },
  )
  await page.goto('./')
  const card = page
    .getByRole('article')
    .filter({
      has: page.getByRole('heading', { name: replacement!.title, exact: true }),
    })
  await expect(
    card.getByRole('button', { name: 'Owned', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.collection-summary')).toHaveText(/1 owned/)
})

test('unreadable storage shows feedback without crashing or changing saved data on mount', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('Access denied', 'SecurityError')
      },
    })
  })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await page
    .getByRole('button', { name: 'Buy next', exact: true })
    .first()
    .click()
  await expect(page.getByRole('alert')).toContainText('only saved in this tab')
  await expect(page.locator('.collection-summary')).toHaveText(/1 next to buy/)
  expect(errors).toEqual([])
})

test('corrupt saved data is never overwritten by mounting, editing or retrying', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('maneki-neko-collection', 'corrupt original'),
  )
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await page.getByRole('button', { name: 'Owned', exact: true }).first().click()
  await expect(page.locator('.collection-summary')).toHaveText(/1 owned/)
  await page.getByRole('button', { name: 'Retry saving' }).click()
  expect(
    await page.evaluate(() => localStorage.getItem('maneki-neko-collection')),
  ).toBe('corrupt original')
})

test('retrying unsaved edits preserves another tab’s changes', async ({
  page,
  context,
}) => {
  await page.goto('./')
  const other = await context.newPage()
  await other.goto('./')
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'maneki-neko-collection')
        throw new DOMException('Quota', 'QuotaExceededError')
      original.call(this, key, value)
    }
    Object.defineProperty(window, 'restoreStorageWrites', {
      value: () => {
        Storage.prototype.setItem = original
      },
    })
  })
  await page.getByRole('button', { name: 'Owned', exact: true }).first().click()
  await expect(page.getByRole('alert')).toContainText('only saved in this tab')
  const otherCard = other
    .getByRole('article')
    .filter({
      has: other.getByRole('heading', { name: second.title, exact: true }),
    })
  await otherCard.getByRole('button', { name: 'Buy next', exact: true }).click()
  await page.evaluate(() =>
    (
      window as typeof window & { restoreStorageWrites: () => void }
    ).restoreStorageWrites(),
  )
  await page.getByRole('button', { name: 'Retry saving' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('.collection-summary')).toHaveText(
    /1 owned.*1 next to buy/s,
  )
  await expect(other.locator('.collection-summary')).toHaveText(
    /1 owned.*1 next to buy/s,
  )
})
