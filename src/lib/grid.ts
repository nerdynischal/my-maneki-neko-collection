export const GRID_COLUMN_COUNTS = [2, 3, 4, 5, 6] as const

export function getFillerCount(columnCount: number, itemCount: number) {
  return (columnCount - (itemCount % columnCount)) % columnCount
}
