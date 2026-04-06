export type LlmProviderResult = {
  text: string
  provider: string
}

export const translateWithProvider = async (text: string): Promise<LlmProviderResult> => {
  return { text, provider: 'stub-ai' }
}