"use client"

import { Button } from "@/components/ui/button"
import { StarIcon, StarOffIcon } from "lucide-react"
import { useOptimistic, useTransition, type ComponentProps } from "react"
import { toast } from "sonner"
import { toggleStarMarked } from "../actions"

type MarkedToggleButtonProps = ComponentProps<typeof Button> & {
  markedForRevision: boolean
  id: string
}

export function MarkedToggleButton({
  markedForRevision,
  id,
  onClick,
  className,
  children,
  ...props
}: MarkedToggleButtonProps) {
  const [isMarked, setOptimisticMark] = useOptimistic(markedForRevision)
  const [isPending, startTransition] = useTransition()

  const handleToggle: NonNullable<ComponentProps<typeof Button>["onClick"]> = (event) => {
    onClick?.(event)
    if (event.defaultPrevented || isPending) return

    const nextMark = !isMarked
    startTransition(async () => {
      setOptimisticMark(nextMark)
      try {
        const result = await toggleStarMarked(id, nextMark)
        if (!result.success) throw new Error(result.error)
        toast.success(nextMark ? "Added to Favorites" : "Removed from Favorites")
      } catch {
        toast.error("Failed to update favorite")
      }
    })
  }

  return (
    <Button
      variant="ghost"
      className={`flex w-full items-center justify-start rounded-md px-2 py-1.5 text-sm ${className ?? ""}`}
      aria-pressed={isMarked}
      disabled={isPending}
      onClick={handleToggle}
      {...props}
    >
      {isMarked ? (
        <StarIcon size={16} className="mr-2 text-red-500" />
      ) : (
        <StarOffIcon size={16} className="mr-2 text-gray-500" />
      )}
      {children || (isMarked ? "Remove Favorite" : "Add to Favorites")}
    </Button>
  )
}
