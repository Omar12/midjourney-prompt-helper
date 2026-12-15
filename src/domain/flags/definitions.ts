import type { FlagDefinition } from './schema'

/**
 * Parameter compatibility per Midjourney version (V9 became the default on 2026-12-09).
 * Source: V9 reference for prompt builders (Dec 2026), section 2.
 *
 * ARRAY ORDER IS PROMPT ORDER: the serializer emits flags in this order, then the
 * version parameter last. Recommended order: --ar, --stylize, --chaos, --raw, --tile,
 * --weird, --no, --sref/--sw, --oref/--ow, --p, --seed, --thinking, then the model
 * (version parameter, followed by any afterVersion flag such as --sd/--hd).
 */
export const ALL_VERSION_IDS = ['v9', 'v8.2', 'v7', 'v6.1', 'niji7', 'niji6'] as const

/** Versions that use the V8-era SD/HD switch and the Edit Model. */
const SD_HD_VERSIONS = ['v9', 'v8.2']
const V9_ONLY = ['v9']
const V7_ONLY = ['v7']

export const FLAG_DEFINITIONS: FlagDefinition[] = [
  {
    id: 'ar',
    label: 'Aspect Ratio',
    paramName: '--ar',
    control: {
      type: 'aspect-ratio',
      presets: ['1:1', '4:5', '3:2', '2:3', '16:9', '9:16', '21:9'],
    },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'stylize',
    label: 'Stylize',
    paramName: '--stylize',
    control: { type: 'slider', min: 0, max: 1000, step: 1 },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'chaos',
    label: 'Chaos',
    paramName: '--chaos',
    control: { type: 'slider', min: 0, max: 100, step: 1 },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'raw',
    label: 'Raw',
    paramName: '--raw',
    control: {
      type: 'toggle',
      description: 'Less Midjourney styling; more literal output.',
    },
    availableOn: [...ALL_VERSION_IDS],
    // V7 and older spell it --style raw.
    paramByVersion: { v7: '--style raw', 'v6.1': '--style raw', niji6: '--style raw' },
  },
  {
    id: 'tile',
    label: 'Tile',
    paramName: '--tile',
    control: {
      type: 'choice',
      options: [
        { value: 'both', label: 'Both ways', fragment: '--tile' },
        {
          value: 'x',
          label: 'Horizontal',
          fragment: '--tile x',
          availableOn: V9_ONLY,
          unsupportedHint:
            '--tile x is new in V9 and was left out. Older models only support plain --tile.',
        },
        {
          value: 'y',
          label: 'Vertical',
          fragment: '--tile y',
          availableOn: V9_ONLY,
          unsupportedHint:
            '--tile y is new in V9 and was left out. Older models only support plain --tile.',
        },
      ],
    },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'weird',
    label: 'Weird',
    paramName: '--weird',
    control: { type: 'slider', min: 0, max: 3000, step: 1 },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'no',
    label: 'Exclude (--no)',
    paramName: '--no',
    control: {
      type: 'text',
      placeholder: 'trees, text, watermark',
      maxLength: 500,
    },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'sref',
    label: 'Style Reference (--sref)',
    paramName: '--sref',
    control: {
      type: 'text',
      placeholder: 'sref code or image URL',
      maxLength: 1000,
    },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'sw',
    label: 'Style Weight (--sw)',
    paramName: '--sw',
    control: { type: 'slider', min: 0, max: 1000, step: 1, defaultValue: 100 },
    availableOn: [...ALL_VERSION_IDS],
    requires: 'sref',
  },
  {
    id: 'oref',
    label: 'Omni Reference (--oref)',
    paramName: '--oref',
    control: {
      type: 'text',
      placeholder: 'image URL (V7 only)',
      maxLength: 1000,
    },
    availableOn: V7_ONLY,
    unsupportedHint:
      'Omni Reference needs V7 and was left out. On V8.2 and V9, attach the image to the Edit Model instead.',
  },
  {
    id: 'ow',
    label: 'Omni Weight (--ow)',
    paramName: '--ow',
    control: { type: 'slider', min: 1, max: 1000, step: 1, defaultValue: 100 },
    availableOn: V7_ONLY,
    requires: 'oref',
    unsupportedHint: '--ow only works with Omni Reference on V7 and was left out.',
  },
  {
    id: 'p',
    label: 'Personalization (--p)',
    paramName: '--p',
    control: {
      type: 'text',
      placeholder: 'profile or moodboard code',
      maxLength: 200,
    },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'seed',
    label: 'Seed',
    paramName: '--seed',
    control: { type: 'number', min: 0, max: 4294967295 },
    availableOn: [...ALL_VERSION_IDS],
  },
  {
    id: 'thinking',
    label: 'Thinking',
    paramName: '--thinking',
    control: {
      type: 'toggle',
      description: 'First-pass Thinking Mode. Better prompt following and text. Costs extra GPU time.',
    },
    availableOn: V9_ONLY,
    unsupportedHint:
      'First-pass Thinking is V9 only and was left out. On V8.2, use Rerun (Thinking) on a finished job.',
  },
  {
    id: 'quality',
    label: 'Resolution',
    paramName: '--hd',
    control: {
      type: 'choice',
      options: [
        { value: 'sd', label: 'SD (explore)', fragment: '--sd' },
        { value: 'hd', label: 'HD (final)', fragment: '--hd' },
      ],
    },
    availableOn: SD_HD_VERSIONS,
    unsupportedHint: '--sd/--hd only apply to V8.2 and V9 and were left out.',
    afterVersion: true,
  },
]
