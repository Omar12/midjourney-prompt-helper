import { z } from 'zod'

const SliderControlSchema = z.object({
  type: z.literal('slider'),
  min: z.number(),
  max: z.number(),
  step: z.number().default(1),
  /** Value the slider starts at when first enabled. Defaults to min. */
  defaultValue: z.number().optional(),
})

const NumberControlSchema = z.object({
  type: z.literal('number'),
  min: z.number(),
  max: z.number(),
})

const AspectRatioControlSchema = z.object({
  type: z.literal('aspect-ratio'),
  presets: z.array(z.string()),
})

const TextControlSchema = z.object({
  type: z.literal('text'),
  placeholder: z.string().optional(),
  maxLength: z.number().optional(),
})

/** On/off flag with no value (e.g. --thinking, --raw). Stored value is `true`. */
const ToggleControlSchema = z.object({
  type: z.literal('toggle'),
  description: z.string().optional(),
})

export const ChoiceOptionSchema = z.object({
  value: z.string(),
  label: z.string(),
  /** Exact prompt fragment emitted for this option (e.g. '--tile x', '--hd'). */
  fragment: z.string(),
  /** Restrict this option to some versions. Omit = every version the flag is on. */
  availableOn: z.array(z.string()).optional(),
  /** Warning shown when this option is set but the selected version can't use it. */
  unsupportedHint: z.string().optional(),
})

/** Pick one of a fixed set of options (e.g. tiling direction, SD/HD). */
const ChoiceControlSchema = z.object({
  type: z.literal('choice'),
  options: z.array(ChoiceOptionSchema),
})

export const ControlSpecSchema = z.discriminatedUnion('type', [
  SliderControlSchema,
  NumberControlSchema,
  AspectRatioControlSchema,
  TextControlSchema,
  ToggleControlSchema,
  ChoiceControlSchema,
])

export const VersionDefinitionSchema = z.object({
  id: z.string(),
  label: z.string(),
  parameter: z.string(),
  supportedFlagIds: z.array(z.string()),
  /** Optional one-line note shown as a tip when this version is selected. */
  tip: z.string().optional(),
})

export const FlagDefinitionSchema = z.object({
  id: z.string(),
  label: z.string(),
  paramName: z.string(),
  control: ControlSpecSchema,
  availableOn: z.array(z.string()),
  /** Per-version parameter override (e.g. raw is '--style raw' on V7 and older). */
  paramByVersion: z.record(z.string(), z.string()).optional(),
  /** Another flag id that must also be set for this flag to be emitted (e.g. --sw needs --sref). */
  requires: z.string().optional(),
  /** Warning shown when this flag is set but the selected version can't use it. */
  unsupportedHint: z.string().optional(),
  /** Emit after the version parameter, as part of the model flag (e.g. '--v 9 --hd'). */
  afterVersion: z.boolean().optional(),
})

export type VersionDefinition = z.infer<typeof VersionDefinitionSchema>
export type FlagDefinition = z.infer<typeof FlagDefinitionSchema>
export type ControlSpec = z.infer<typeof ControlSpecSchema>
export type ChoiceOption = z.infer<typeof ChoiceOptionSchema>
