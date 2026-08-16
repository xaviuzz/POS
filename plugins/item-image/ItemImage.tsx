import type { Item } from '@domain/types'

interface ItemImageProps {
  item: Item
  src: string
}

export function ItemImage({ item, src }: ItemImageProps) {
  if (!src) return null
  return <img src={src} alt={item.name} className="h-24 w-full rounded-t-lg object-cover" />
}
