"use client"

import { ReactNode } from "react"

/**
 * Renders the selected item's label inside SelectValue.
 * Use like:
 *   <SelectValue>
 *     <SelectLabel value={selectedId} items={sessions} labelKey="name" />
 *     or "placeholder text"
 *   </SelectValue>
 *
 * When `value` is empty/null, the children fallback is rendered instead.
 */
export function SelectLabel<T extends Record<string, any>>({
  value,
  items,
  labelKey,
  format,
}: {
  value: string
  items?: T[]
  labelKey?: keyof T
  format?: (item: T) => ReactNode
}) {
  if (!value || !items) return null

  const item = items.find((i) => i._id === value || i.id === value)
  if (!item) return <>{value}</>

  if (format) return <>{format(item)}</>
  if (labelKey) return <>{String(item[labelKey])}</>

  return <>{value}</>
}
