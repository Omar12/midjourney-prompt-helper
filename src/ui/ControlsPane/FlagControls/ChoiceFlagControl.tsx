import { Button } from '@/components/ui/button'
import type { ChoiceOption, FlagDefinition } from '@/domain/flags'

interface ChoiceControl {
  type: 'choice'
  options: ChoiceOption[]
}

interface ChoiceFlagControlProps {
  def: Omit<FlagDefinition, 'control'> & { control: ChoiceControl }
  /** Selected version; options restricted to other versions are hidden. Null shows all. */
  versionId: string | null
  value: string | null
  isSet: boolean
  onChange: (v: string) => void
  onClear: () => void
}

// One-of-N flag (e.g. --tile / --tile x / --tile y, --sd / --hd). Mirrors ARControl:
// clicking the active option does not deselect; clearing is via the × button.
export function ChoiceFlagControl({
  def,
  versionId,
  value,
  isSet,
  onChange,
  onClear,
}: ChoiceFlagControlProps) {
  const options = def.control.options.filter(
    (o) => versionId === null || !o.availableOn || o.availableOn.includes(versionId),
  )

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{def.label}</span>
        {isSet && (
          <Button
            size="icon"
            variant="ghost"
            className="min-w-[44px] min-h-[44px] size-auto p-1 rounded-sm"
            aria-label={`Clear ${def.label}`}
            onClick={onClear}
          >
            ✕
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = isSet && value === option.value
          return (
            <Button
              key={option.value}
              size="sm"
              variant={active ? 'default' : 'outline'}
              aria-pressed={active}
              onClick={() => {
                if (!active) onChange(option.value)
              }}
            >
              {option.label}
            </Button>
          )
        })}
      </div>
    </div>
  )
}
