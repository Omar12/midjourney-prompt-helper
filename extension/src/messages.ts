import type { EnhanceResult } from '@/domain/ai/enhance'

export const STORAGE_KEY = 'openrouterKey'
export const STORAGE_MODEL = 'model'

export type ExtMessage =
  | { type: 'enhance'; prompt: string }
  | { type: 'openOptions' }

export type EnhanceReply = EnhanceResult
