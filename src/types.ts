export type ProductImage = {
  src: string
  width: number
  height: number
  alt: string
}

export type Product = {
  id: number
  previousIds?: number[]
  title: string
  handle: string
  productType: string
  sku: string | null
  description: string
  image: ProductImage | null
  readMoreImages: ProductImage[]
  url: string
}

export type Catalog = {
  source: string
  generatedAt: string
  totalSourceProducts: number
  includedCount: number
  excludedCount: number
  products: Product[]
}
