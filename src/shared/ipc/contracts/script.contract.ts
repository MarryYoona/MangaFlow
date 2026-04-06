import type { ScriptMeta } from '../../types'

export interface IpcScriptContracts {
  list: {
    req: []
    res: ScriptMeta[]
  }
  import: {
    req: [filePath: string]
    res: ScriptMeta
  }
  remove: {
    req: [scriptId: string]
    res: boolean
  }
  toggleEnabled: {
    req: [scriptId: string, enabled: boolean]
    res: boolean
  }
}