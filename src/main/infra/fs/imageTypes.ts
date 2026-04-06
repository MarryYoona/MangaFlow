import { extname } from 'node:path'

export const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif'])

export const isImageName = (name: string): boolean => IMAGE_EXTS.has(extname(name).toLowerCase())