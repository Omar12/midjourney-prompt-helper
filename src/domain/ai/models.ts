// Kept in its own dependency-free module so light bundles (e.g. the Firefox
// extension's settings page) can read it without pulling in the AI SDK.
// openai/* endpoints are never filtered by OpenRouter's data-training privacy policy
// (unlike Google/free models, which 404 "No endpoints found" when logging is disabled),
// so this is the most reliable BYO-key default for structured-output calls.
export const DEFAULT_MODEL = 'openai/gpt-4o-mini'
