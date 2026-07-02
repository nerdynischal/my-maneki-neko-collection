import { mkdir, writeFile } from 'node:fs/promises'

const SOURCE =
  'https://donkey-products.com/en/collections/manekineko/products.json?limit=250'
const PRODUCT_BASE_URL = 'https://donkey-products.com/en/products/'
const OUTPUT_PATH = new URL('../src/data/products.json', import.meta.url)
const REJECTS_PATH = new URL('../src/data/rejected-products.json', import.meta.url)

const excludedTitleTerms = [
  'bottle',
  'candle',
  'kerze',
  'keychain',
  'keyring',
  'mug',
  'snowglobe',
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

function isCatFigure(product) {
  const title = normalize(product.title)
  const productType = normalize(product.product_type)
  const tags = product.tags.map(normalize).join(' ')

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

function preferNormalSize(products) {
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
  const imageTags = product.body_html.match(/<img[^>]+>/gi) ?? []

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
        src: decodeHtml(src),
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

function mapProduct(product) {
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

const response = await fetch(SOURCE)

if (!response.ok) {
  throw new Error(`Failed to fetch products: ${response.status}`)
}

const data = await response.json()
const products = data.products ?? []
const figureProducts = products.filter(isCatFigure)
const included = preferNormalSize(figureProducts).map(mapProduct)
const skippedSizes = figureProducts
  .filter((product) => !included.some((item) => item.id === product.id))
  .map((product) => ({
    id: product.id,
    title: product.title,
    productType: product.product_type,
    handle: product.handle,
    reason: 'Duplicate size variant',
  }))
const rejected = products
  .filter((product) => !isCatFigure(product))
  .map((product) => ({
    id: product.id,
    title: product.title,
    productType: product.product_type,
    handle: product.handle,
    reason: 'Non-figure product',
  }))

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true })

await writeFile(
  OUTPUT_PATH,
  `${JSON.stringify(
    {
      source: SOURCE,
      generatedAt: new Date().toISOString(),
      totalSourceProducts: products.length,
      includedCount: included.length,
      excludedCount: rejected.length + skippedSizes.length,
      products: included,
    },
    null,
    2,
  )}\n`,
)

await writeFile(
  REJECTS_PATH,
  `${JSON.stringify([...rejected, ...skippedSizes], null, 2)}\n`,
)

console.log(`Imported ${included.length} cat figures.`)
console.log(`Rejected ${rejected.length} non-figure products.`)
console.log(`Skipped ${skippedSizes.length} duplicate size variants.`)
