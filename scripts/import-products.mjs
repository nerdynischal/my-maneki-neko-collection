import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const SOURCE =
  'https://donkey-products.com/en/collections/manekineko/products.json?limit=250'
const PRODUCT_BASE_URL = 'https://donkey-products.com/en/products/'
const OUTPUT_PATH = new URL('../src/data/products.json', import.meta.url)
const REJECTS_PATH = new URL(
  '../src/data/rejected-products.json',
  import.meta.url,
)

const excludedTitleTerms = [
  'bottle',
  'candle',
  'kerze',
  'keychain',
  'keyring',
  'mug',
  'snowglobe',
  'money box',
  'spardose',
]

const excludedTypeTerms = [
  'bottle',
  'glitzerkugel',
  'key chain',
  'kerze',
  'lucky mug',
  'money box',
  'schlüsselanhänger',
  'snowglobe',
  'spardose',
]

const includedTypeTerms = ['lucky cat', 'maneki neko', 'winkekatze']
const colorAliases = new Map([
  ['schwarz', 'black'],
  ['whire', 'white'],
])

function normalize(value) {
  return String(value ?? '').toLowerCase()
}

export function isCatFigure(product) {
  const title = normalize(product.title)
  const productType = normalize(product.product_type)
  const tags = (
    Array.isArray(product.tags)
      ? product.tags
      : String(product.tags ?? '').split(',')
  )
    .map(normalize)
    .join(' ')

  if (excludedTitleTerms.some((term) => title.includes(term))) {
    return false
  }

  if (excludedTypeTerms.some((term) => productType.includes(term))) {
    return false
  }

  return includedTypeTerms.some(
    (term) => productType.includes(term) || tags.includes(term),
  )
}

function getSizeRank(product) {
  const title = normalize(product.title)

  if (title.includes('mini')) {
    return 3
  }

  if (title.includes('solar')) {
    return 2
  }

  return 1
}

function getCatalogKey(product) {
  let key = normalize(product.title)

  key = key
    .replace(/[“„"][^“„"]+[”"]?/g, '')
    .replace(/\blucky cat\b/g, '')
    .replace(/\bwinkekatze\b/g, '')
    .replace(/\bmaneki neko\b/g, '')
    .replace(/\bspecial edition\b/g, '')
    .replace(/\bmini\b/g, '')
    .replace(/\bsolar\b/g, '')
    .replace(/\bclassic\b/g, '')
    .replace(/\s+-\s+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  for (const [from, to] of colorAliases) {
    key = key.replace(new RegExp(`\\b${from}\\b`, 'g'), to)
  }

  key = key.replace(/\s+/g, ' ').trim()

  return key || normalize(product.handle)
}

export function preferNormalSize(products) {
  const preferred = new Map()

  for (const product of products) {
    const key = getCatalogKey(product)
    const current = preferred.get(key)

    if (!current || getSizeRank(product) < getSizeRank(current)) {
      preferred.set(key, product)
    }
  }

  return [...preferred.values()]
}

function getAttribute(value, name) {
  return value.match(new RegExp(`${name}=["']([^"']+)["']`, 'i'))?.[1] ?? null
}

function decodeHtml(value) {
  return value
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function extractReadMoreImages(product) {
  const imageTags = (product.body_html ?? '').match(/<img[^>]+>/gi) ?? []

  return imageTags
    .map((tag) => {
      const src = getAttribute(tag, 'src')
      const width = Number(getAttribute(tag, 'width') ?? 0)
      const height = Number(getAttribute(tag, 'height') ?? 0)
      const alt = getAttribute(tag, 'alt') ?? product.title

      if (!src || src.includes('Warnhinweis-Icon')) {
        return null
      }

      if ((width > 0 && width < 120) || (height > 0 && height < 120)) {
        return null
      }

      return {
        src: new URL(decodeHtml(src), PRODUCT_BASE_URL).href,
        width: width || 1200,
        height: height || 1200,
        alt: alt || product.title,
      }
    })
    .filter(Boolean)
}

function extractDescription(product) {
  let html = product.body_html ?? ''

  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<small[\s\S]*?<\/small>/gi, '')
    .replace(/<img[^>]*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<(ul|ol)[^>]*>/gi, '\n')
    .replace(/<\/(p|div|li|ul|ol|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '')

  let text = decodeHtml(html)
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const specsStart = text.search(
    /(^|\n)\s*(material|colour|color|size|weight|item[-\s]*no|artikel[-\s]*nr|sku)\s*[:.]/i,
  )

  if (specsStart > -1) {
    text = text.slice(0, specsStart).trim()
  }

  return text
}

export function mapProduct(product) {
  const image = product.images[0]

  return {
    id: product.id,
    title: product.title,
    handle: product.handle,
    productType: product.product_type || 'Lucky Cat',
    sku: product.variants[0]?.sku ?? null,
    description: extractDescription(product),
    image: image
      ? {
          src: image.src,
          width: image.width,
          height: image.height,
          alt: product.title,
        }
      : null,
    readMoreImages: extractReadMoreImages(product),
    url: `${PRODUCT_BASE_URL}${product.handle}`,
  }
}

export function validateSourceProducts(value) {
  if (!value || !Array.isArray(value.products) || value.products.length === 0) {
    throw new Error(
      'Product feed must contain a nonempty products array. Existing catalog was not changed.',
    )
  }
  const ids = new Set()
  for (const product of value.products) {
    if (
      !product ||
      !Number.isSafeInteger(product.id) ||
      product.id <= 0 ||
      ids.has(product.id) ||
      typeof product.title !== 'string' ||
      !product.title.trim() ||
      typeof product.handle !== 'string' ||
      !product.handle.trim() ||
      !Array.isArray(product.images) ||
      !Array.isArray(product.variants) ||
      (product.product_type != null &&
        typeof product.product_type !== 'string') ||
      (product.tags != null &&
        typeof product.tags !== 'string' &&
        (!Array.isArray(product.tags) ||
          !product.tags.every((tag) => typeof tag === 'string'))) ||
      !product.variants.every(
        (variant) =>
          variant && (variant.sku == null || typeof variant.sku === 'string'),
      ) ||
      (product.body_html != null && typeof product.body_html !== 'string')
    ) {
      throw new Error(
        'Product feed contains invalid or duplicate products. Existing catalog was not changed.',
      )
    }
    for (const image of product.images) {
      if (
        !image ||
        !isImageUrl(image.src) ||
        !Number.isFinite(image.width) ||
        image.width <= 0 ||
        !Number.isFinite(image.height) ||
        image.height <= 0
      )
        throw new Error('Invalid product image.')
    }
    ids.add(product.id)
  }
  return value.products
}

function isImageUrl(value) {
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export async function fetchPage(
  url,
  { fetchImpl = fetch, sleep = delay, attempts = 3 } = {},
) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const response = await fetchImpl(url, {
      signal: AbortSignal.timeout(15000),
      headers: { Accept: 'application/json' },
    })
    if (response.ok) return response.json()
    if (
      (response.status === 429 || response.status >= 500) &&
      attempt < attempts - 1
    ) {
      const retryAfter = response.headers.get('retry-after')
      const seconds = retryAfter === null ? 2 ** attempt : Number(retryAfter)
      const waitMs = Number.isFinite(seconds)
        ? seconds * 1000
        : Date.parse(retryAfter) - Date.now()
      if (!Number.isFinite(waitMs) || waitMs > 30000)
        throw new Error(
          `Product feed is rate limited (${response.status}); try again later.`,
        )
      await sleep(Math.max(0, waitMs))
      continue
    }
    throw new Error(
      `Failed to fetch products: ${response.status}. Existing catalog was not changed.`,
    )
  }
}

export async function fetchSourceProducts(options = {}) {
  const products = []
  const seen = new Set()
  for (let page = 1; page <= 20; page++) {
    const url = new URL(SOURCE)
    url.searchParams.set('page', String(page))
    const data = await fetchPage(url, options)
    // An empty page after a full page marks the end of the collection.
    if (page > 1 && Array.isArray(data?.products) && data.products.length === 0)
      return products
    const batch = validateSourceProducts(data)
    for (const product of batch) {
      if (seen.has(product.id))
        throw new Error(
          'Product feed repeated a page. Existing catalog was not changed.',
        )
      seen.add(product.id)
      products.push(product)
    }
    if (batch.length < 250) return products
  }
  throw new Error(
    'Product feed exceeded the pagination limit. Existing catalog was not changed.',
  )
}

export function buildCatalog(
  products,
  previousCatalog,
  { allowRemovals = false } = {},
) {
  validateSourceProducts({ products })
  const figureProducts = products.filter(isCatFigure)
  const included = preferNormalSize(figureProducts).map(mapProduct)
  if (!included.length)
    throw new Error('No cat figures found. Existing catalog was not changed.')
  for (const product of included) {
    if (
      !product.image ||
      !product.description.trim() ||
      product.readMoreImages.some((image) => !isImageUrl(image.src))
    ) {
      throw new Error(
        `Incomplete figure data: ${product.title}. Existing catalog was not changed.`,
      )
    }
  }
  // A feed can replace an ID or introduce a preferred normal-size variant.
  // Preserve prior IDs for the same logical figure so saved ownership survives.
  for (const product of included) {
    const predecessors = (previousCatalog?.products ?? []).filter(
      (old) =>
        old.handle === product.handle ||
        getCatalogKey(old) === getCatalogKey(product),
    )
    const previousIds = [
      ...new Set(
        predecessors.flatMap((old) => [old.id, ...(old.previousIds ?? [])]),
      ),
    ].filter((id) => id !== product.id)
    if (previousIds.length) product.previousIds = previousIds
  }
  const includedIds = new Set(included.map((product) => product.id))
  const removed = (previousCatalog?.products ?? []).filter(
    (product) => !includedIds.has(product.id),
  )
  // Every removal needs a deliberate review, even if additions hide a reduction.
  if (removed.length && !allowRemovals) {
    throw new Error(
      `Import would remove ${removed.length} figures: ${removed.map((p) => p.title).join(', ')}. Review the source, then use --allow-removals if intended.`,
    )
  }
  const rejected = products
    .filter((product) => !includedIds.has(product.id))
    .map((product) => ({
      id: product.id,
      title: product.title,
      productType: product.product_type,
      handle: product.handle,
      reason: isCatFigure(product)
        ? 'Duplicate size variant'
        : 'Non-figure product',
    }))
  return {
    catalog: {
      source: SOURCE,
      generatedAt: new Date().toISOString(),
      totalSourceProducts: products.length,
      includedCount: included.length,
      excludedCount: rejected.length,
      products: included,
    },
    rejected,
    removed,
  }
}

export async function writeOutputs(
  catalog,
  rejected,
  { outputPath = OUTPUT_PATH, rejectsPath = REJECTS_PATH } = {},
) {
  const entries = [
    { path: outputPath, data: catalog },
    { path: rejectsPath, data: rejected },
  ]
  const token = `${process.pid}-${crypto.randomUUID()}`
  const staged = []
  const replaced = []
  try {
    // Read originals and stage both files before replacing either one.
    for (const entry of entries) {
      entry.path =
        entry.path instanceof URL ? entry.path : pathToFileURL(entry.path)
      entry.temp = new URL(`${entry.path.href}.${token}.tmp`)
      try {
        entry.previous = await readFile(entry.path)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
      staged.push(entry)
      await writeFile(entry.temp, `${JSON.stringify(entry.data, null, 2)}\n`, {
        flag: 'wx',
      })
    }
    for (const entry of entries) {
      await rename(entry.temp, entry.path)
      replaced.push(entry)
    }
  } catch (error) {
    for (const entry of replaced.reverse()) {
      if (entry.previous === undefined) await unlink(entry.path)
      else {
        await writeFile(entry.temp, entry.previous)
        await rename(entry.temp, entry.path)
      }
    }
    throw error
  } finally {
    await Promise.all(
      staged.map((entry) =>
        unlink(entry.temp).catch((error) => {
          if (error.code !== 'ENOENT') throw error
        }),
      ),
    )
  }
}

async function main() {
  const allowedFlags = new Set(['--allow-removals', '--dry-run'])
  for (const arg of process.argv.slice(2)) {
    if (!allowedFlags.has(arg)) throw new Error(`Unknown argument: ${arg}`)
  }
  let previous
  try {
    previous = JSON.parse(await readFile(OUTPUT_PATH, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const products = await fetchSourceProducts()
  const result = buildCatalog(products, previous, {
    allowRemovals:
      process.argv.includes('--allow-removals') ||
      process.argv.includes('--dry-run'),
  })
  const oldIds = new Set(
    (previous?.products ?? []).map((product) => product.id),
  )
  console.log(
    `Source products: ${products.length}. Figures: ${result.catalog.includedCount}. Excluded: ${result.rejected.length}.`,
  )
  console.log(
    'Added:',
    result.catalog.products
      .filter((product) => !oldIds.has(product.id))
      .map((product) => product.title),
  )
  console.log(
    'Removed:',
    result.removed.map((product) => product.title),
  )
  if (process.argv.includes('--dry-run')) return
  await mkdir(new URL('../src/data/', import.meta.url), { recursive: true })
  await writeOutputs(result.catalog, result.rejected)
  console.log('Catalog and rejection list updated.')
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
