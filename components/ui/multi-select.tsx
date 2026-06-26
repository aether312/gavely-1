"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { RiCheckLine, RiArrowDownSLine } from "@remixicon/react"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"

interface MultiSelectOption {
  _id: string
  label: string
  secondary?: string
}

interface MultiSelectProps {
  options: MultiSelectOption[] | undefined
  selected: string[]
  onChange: (ids: string[]) => void
  placeholder?: string
  emptyText?: string
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "Select...",
  emptyText = "No options available",
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  // Close on outside click
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [open])

  function toggle(id: string) {
    if (selected.includes(id)) {
      onChange(selected.filter((x) => x !== id))
    } else {
      onChange([...selected, id])
    }
  }

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "flex w-full items-center gap-1.5 rounded-2xl border border-transparent bg-input/50 px-3 py-2 text-sm text-left transition-[color,box-shadow] duration-200 outline-none",
          "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30",
          "hover:bg-input/80",
          selected.length === 0 && "text-muted-foreground",
        )}
      >
        <div className="flex flex-1 flex-wrap items-center gap-1">
          {selected.length > 0 ? (
            selected.length <= 3 ? (
              options
                ?.filter((o) => selected.includes(o._id))
                .map((o) => (
                  <Badge key={o._id} variant="secondary" className="text-xs font-normal">
                    {o.label}
                    <button
                      type="button"
                      className="ml-1 hover:text-foreground"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggle(o._id)
                      }}
                    >
                      ×
                    </button>
                  </Badge>
                ))
            ) : (
              <Badge variant="secondary" className="text-xs font-normal">
                {selected.length} selected
              </Badge>
            )
          ) : (
            <span>{placeholder}</span>
          )}
        </div>
        <RiArrowDownSLine
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-2xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/5 dark:ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 overflow-hidden">
          <div className="p-1.5">
            <p className="px-2 py-1 text-xs text-muted-foreground">
              {selected.length} selected — click to toggle
            </p>
          </div>
          <ScrollArea className="max-h-48">
            <div className="p-1 pt-0">
              {options && options.length > 0 ? (
                options.map((opt) => {
                  const isSelected = selected.includes(opt._id)
                  return (
                    <label
                      key={opt._id}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition-colors",
                        "hover:bg-accent hover:text-accent-foreground",
                        isSelected && "bg-accent/50",
                      )}
                    >
                      <CheckboxPrimitive.Root
                        checked={isSelected}
                        onCheckedChange={() => toggle(opt._id)}
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-md border border-input transition-colors",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          isSelected && "border-primary bg-primary text-primary-foreground",
                        )}
                      >
                        <CheckboxPrimitive.Indicator>
                          <RiCheckLine className="size-3" />
                        </CheckboxPrimitive.Indicator>
                      </CheckboxPrimitive.Root>
                      <span className="flex-1 font-medium">{opt.label}</span>
                      {opt.secondary && (
                        <span className="text-xs text-muted-foreground">
                          {opt.secondary}
                        </span>
                      )}
                    </label>
                  )
                })
              ) : (
                <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                  {emptyText}
                </p>
              )}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
