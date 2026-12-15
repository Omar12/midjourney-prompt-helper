import type { VersionDefinition } from './schema'
import { FLAG_DEFINITIONS } from './definitions'

/** Derive supported flags from each flag's availableOn so the two can never drift. */
function supported(versionId: string): string[] {
  return FLAG_DEFINITIONS.filter((f) => f.availableOn.includes(versionId)).map((f) => f.id)
}

export const VERSION_DEFINITIONS: VersionDefinition[] = [
  {
    id: 'v9',
    label: 'V9 (Latest)',
    parameter: '--v 9',
    supportedFlagIds: supported('v9'),
  },
  {
    id: 'v8.2',
    label: 'V8.2',
    parameter: '--v 8.2',
    supportedFlagIds: supported('v8.2'),
  },
  {
    id: 'v7',
    label: 'V7 (Omni Ref)',
    parameter: '--v 7',
    supportedFlagIds: supported('v7'),
  },
  {
    id: 'v6.1',
    label: 'V6.1 (Legacy)',
    parameter: '--v 6.1',
    supportedFlagIds: supported('v6.1'),
  },
  {
    id: 'niji7',
    label: 'Niji 7 (Anime)',
    parameter: '--niji 7',
    supportedFlagIds: supported('niji7'),
    tip: 'Niji is a separate model with no V9 version.',
  },
  {
    id: 'niji6',
    label: 'Niji 6 (Legacy)',
    parameter: '--niji 6',
    supportedFlagIds: supported('niji6'),
    tip: 'Niji is a separate model with no V9 version.',
  },
]

/**
 * Saved prompts may reference versions that are no longer offered.
 * Map them to their closest current equivalent on restore/import.
 */
export const LEGACY_VERSION_MAP: Record<string, string> = {
  'v8.1': 'v8.2',
}

export function migrateVersionId(versionId: string | null): string | null {
  if (versionId === null) return null
  return LEGACY_VERSION_MAP[versionId] ?? versionId
}
