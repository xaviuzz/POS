import type { Line } from '@domain/types'
import { formatPrice } from '@renderer/lib/format'

interface LineListProps {
  lines: Line[]
}

export function LineList({ lines }: LineListProps) {
  return (
    <ul className="flex flex-col gap-2">
      {lines.map((line) => (
        <li key={line.item.id} className="flex items-center justify-between text-sm">
          <span className="text-[var(--color-text-muted)]">
            {line.item.name} &times; {line.quantity}
          </span>
          <span className="font-medium text-[var(--color-text)]">
            {formatPrice(line.item.price * line.quantity)}
          </span>
        </li>
      ))}
    </ul>
  )
}
