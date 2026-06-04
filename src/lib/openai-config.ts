export const DEFAULT_OPENAI_MODEL = 'gpt-5-mini'
export const DEFAULT_OPENAI_MAX_OUTPUT_TOKENS = 4096

function parsePositiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt((value ?? '').trim(), 10)

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback
  }

  return parsed
}

export function getOpenAIConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim() ?? ''

  if (!apiKey) {
    throw new Error('OpenAI is not configured. Set OPENAI_API_KEY.')
  }

  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL
  const maxOutputTokens = parsePositiveInteger(
    process.env.OPENAI_MAX_OUTPUT_TOKENS,
    DEFAULT_OPENAI_MAX_OUTPUT_TOKENS
  )

  return {
    apiKey,
    model,
    maxOutputTokens,
  }
}
