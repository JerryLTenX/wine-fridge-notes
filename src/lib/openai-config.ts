export const DEFAULT_OPENAI_MODEL = 'gpt-5-mini'

export function getOpenAIConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim() ?? ''

  if (!apiKey) {
    throw new Error('OpenAI is not configured. Set OPENAI_API_KEY.')
  }

  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL

  return {
    apiKey,
    model,
  }
}

