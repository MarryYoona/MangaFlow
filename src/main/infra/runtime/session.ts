export type RuntimeSession = { id: string }

export const createRuntimeSession = (): RuntimeSession => ({
  id: `session-${Date.now()}`
})