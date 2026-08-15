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
          <span className="text-slate-700">
            {line.item.name} &times; {line.quantity}
          </span>
          <span className="font-medium text-slate-900">
            {formatPrice(line.item.price * line.quantity)}
          </span>
        </li>
      ))}
    </ul>
  )
}
