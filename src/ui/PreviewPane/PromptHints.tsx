import type { PromptHint } from '@/domain/flags'
import { cn } from '@/lib/utils'

interface PromptHintsProps {
  hints: PromptHint[]
}

// Warnings (flags left out for the selected version, costly combos) and tips
// from the V9 reference. Messages are static strings from the domain layer and
// render as plain text — never as HTML.
export function PromptHints({ hints }: PromptHintsProps) {
  if (hints.length === 0) return null
  return (
    <ul aria-label="Prompt hints" className="flex flex-col gap-2">
      {hints.map((hint) => (
        <li
          key={hint.id}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm leading-snug',
            hint.level === 'warning'
              ? 'border-destructive/40 bg-destructive/10 text-destructive'
              : 'border-primary/20 bg-card text-muted-foreground',
          )}
        >
          <span className="font-medium">{hint.level === 'warning' ? 'Warning: ' : 'Tip: '}</span>
          {hint.message}
        </li>
      ))}
    </ul>
  )
}
