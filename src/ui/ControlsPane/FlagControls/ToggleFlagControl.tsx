import { Switch } from '@base-ui/react/switch'
import { cn } from '@/lib/utils'
import type { FlagDefinition } from '@/domain/flags'

interface ToggleControl {
  type: 'toggle'
  description?: string
}

interface ToggleFlagControlProps {
  def: Omit<FlagDefinition, 'control'> & { control: ToggleControl }
  isSet: boolean
  /** Parent wires to setFlag(def.id, true). */
  onEnable: () => void
  /** Parent wires to unsetFlag(def.id). */
  onClear: () => void
}

// Value-less flag (e.g. --thinking, --raw). All state via props, like SliderFlagControl.
export function ToggleFlagControl({ def, isSet, onEnable, onClear }: ToggleFlagControlProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{def.label}</span>
        <Switch.Root
          checked={isSet}
          onCheckedChange={(checked) => (checked ? onEnable() : onClear())}
          aria-label={`Enable ${def.label}`}
          className={cn(
            'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent',
            'transition-colors duration-200 ease-in-out',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            isSet ? 'bg-primary' : 'bg-input',
          )}
        >
          <Switch.Thumb
            className={cn(
              'pointer-events-none block size-4 rounded-full bg-white shadow-lg ring-0',
              'transition-transform duration-200 ease-in-out',
              isSet ? 'translate-x-4' : 'translate-x-0',
            )}
          />
        </Switch.Root>
      </div>
      {def.control.description && (
        <span className="text-xs text-muted-foreground">{def.control.description}</span>
      )}
    </div>
  )
}
