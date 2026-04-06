import fs from 'fs-extra'
import { basename } from 'path'
import type { ScriptMeta } from './types'
import { loadConfig, saveConfig } from '../../infra/runtime/appConfigStore'
import { loadSearchRuntimeFromFile } from '../../infra/execution/sandbox'

export const listScripts = async (): Promise<ScriptMeta[]> => {
  const conf = await loadConfig()
  return conf.scripts
}

const parseMetaBlock = (content: string): string => {
  const blockMatch = content.match(/\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==/i)
  return blockMatch?.[0] ?? content
}

const parseMetaFromContent = (
  content: string
): Partial<Pick<ScriptMeta, 'name' | 'version' | 'author' | 'match'>> => {
  const result: Partial<Pick<ScriptMeta, 'name' | 'version' | 'author' | 'match'>> = {}
  const target = parseMetaBlock(content)

  const pickOne = (key: 'name' | 'version' | 'author') => {
    const re = new RegExp(String.raw`^\s*\/\/\s*@${key}\s+(.+?)\s*$`, 'im')
    const m = target.match(re)
    return m?.[1]?.trim()
  }

  const pickMulti = (key: 'match') => {
    const re = new RegExp(String.raw`^\s*\/\/\s*@${key}\s+(.+?)\s*$`, 'gim')
    const list: string[] = []
    let m: RegExpExecArray | null
    while ((m = re.exec(target)) !== null) {
      const v = m[1]?.trim()
      if (v) list.push(v)
    }
    return list
  }

  const name = pickOne('name')
  const version = pickOne('version')
  const author = pickOne('author')
  const match = pickMulti('match')

  if (name) result.name = name
  if (version) result.version = version
  if (author) result.author = author
  if (match.length) result.match = match

  return result
}

const parseMetaFromFileName = (filePath: string): Pick<ScriptMeta, 'name' | 'version' | 'author'> => {
  const name = basename(filePath).replace(/\.[^.]+$/, '')
  return { name, version: '0.0.1', author: undefined }
}

const normalizeString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const s = value.trim()
  return s || undefined
}

const normalizeStringArray = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined
  const list = value.map((v) => (typeof v === 'string' ? v.trim() : '')).filter(Boolean)
  return list.length ? list : undefined
}

const parseMetaFromModule = async (
  filePath: string
): Promise<Partial<Pick<ScriptMeta, 'id' | 'name' | 'version' | 'author' | 'match'>>> => {
  const runtime = await loadSearchRuntimeFromFile(filePath)
  const meta = (runtime as { meta?: Record<string, unknown> }).meta
  if (!meta || typeof meta !== 'object') return {}

  return {
    id: normalizeString(meta.id),
    name: normalizeString(meta.name),
    version: normalizeString(meta.version),
    author: normalizeString(meta.author),
    match: normalizeStringArray(meta.match)
  }
}

export const importScript = async (filePath: string): Promise<ScriptMeta> => {
  const exists = await fs.pathExists(filePath)
  if (!exists) throw new Error('脚本文件不存在')

  const metaFromName = parseMetaFromFileName(filePath)

  let metaFromContent: Partial<Pick<ScriptMeta, 'name' | 'version' | 'author' | 'match'>> = {}
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    metaFromContent = parseMetaFromContent(content)
  } catch {}

  let metaFromModule: Partial<Pick<ScriptMeta, 'id' | 'name' | 'version' | 'author' | 'match'>> = {}
  try {
    metaFromModule = await parseMetaFromModule(filePath)
  } catch {}

  const conf = await loadConfig()

  const scriptId = `script-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const item: ScriptMeta = {
    id: scriptId,
    name: metaFromModule.name ?? metaFromContent.name ?? metaFromName.name,
    version: metaFromModule.version ?? metaFromContent.version ?? metaFromName.version,
    author: metaFromModule.author ?? metaFromContent.author ?? metaFromName.author,
    enabled: true,
    filePath,
    match: metaFromModule.match ?? metaFromContent.match ?? [],
    engineVersion: 1
  }

  conf.scripts.push(item)
  await saveConfig(conf)
  return item
}

export const removeScript = async (scriptId: string): Promise<boolean> => {
  const conf = await loadConfig()
  const idx = conf.scripts.findIndex((s) => s.id === scriptId)
  if (idx < 0) return false
  conf.scripts.splice(idx, 1)
  await saveConfig(conf)
  return true
}

export const toggleScriptEnabled = async (scriptId: string, enabled: boolean): Promise<boolean> => {
  const conf = await loadConfig()
  const target = conf.scripts.find((s) => s.id === scriptId)
  if (!target) return false
  target.enabled = enabled
  await saveConfig(conf)
  return true
}