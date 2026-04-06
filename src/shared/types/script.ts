export interface ScriptMeta {
  id: string
  name: string
  version: string
  author?: string
  enabled: boolean

  filePath: string
  match: string[]
  engineVersion: 1
}