import path from 'node:path'
import sharp from 'sharp'

function extOf(filePath: string): string {
  return path.extname(filePath || '').toLowerCase()
}

function isTargetImageExt(ext: string): boolean {
  return ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp'
}

export async function stripImageMetadataByPath(filePath: string, input: Buffer): Promise<Buffer> {
  const ext = extOf(filePath)
  if (!isTargetImageExt(ext)) return input

  try {
    const img = sharp(input, { failOn: 'none', animated: false }).rotate()

    if (ext === '.jpg' || ext === '.jpeg') {
      return await img.jpeg({ quality: 95, mozjpeg: true }).toBuffer()
    }

    if (ext === '.png') {
      return await img.png({ compressionLevel: 9 }).toBuffer()
    }

    return await img.webp({ quality: 95 }).toBuffer()
  } catch {
    return input
  }
}