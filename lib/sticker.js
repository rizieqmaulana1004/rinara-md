// Konversi sticker lokal: gambar (JPG/PNG/WebP/GIF statis) via
// sharp, video/GIF animasi via ffmpeg-static. Tanpa API luar.
import { execFile } from 'child_process'
import { mkdtemp, writeFile, readFile, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { promisify } from 'util'
import sharp from 'sharp'
import ffmpegPath from 'ffmpeg-static'

const run = promisify(execFile)
const SIZE = 512

export async function imageToSticker(buf) {
  let quality = 82
  for (let i = 0; i < 4; i++) {
    const out = await sharp(buf, { animated: false })
      .rotate()
      .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality, effort: 4 })
      .toBuffer()
    if (out.length <= 500 * 1024 || quality <= 40) return out
    quality -= 16
  }
}

export async function stickerToImage(buf) {
  return sharp(buf, { animated: false }).png().toBuffer()
}

export async function videoToSticker(buf, ext = 'mp4') {
  if (!ffmpegPath) throw new Error('ffmpeg tidak tersedia')
  const dir = await mkdtemp(join(tmpdir(), 'rinara-sticker-'))
  const input = join(dir, `in.${ext.replace(/[^a-z0-9]/gi, '') || 'mp4'}`)
  const output = join(dir, 'out.webp')
  try {
    await writeFile(input, buf)
    await run(ffmpegPath, [
      '-y', '-t', '6', '-i', input,
      '-vf', `fps=15,scale=${SIZE}:${SIZE}:force_original_aspect_ratio=decrease,pad=${SIZE}:${SIZE}:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=yuva420p`,
      '-an', '-loop', '0', '-c:v', 'libwebp', '-quality', '70',
      '-compression_level', '4', output,
    ], { timeout: 60000, maxBuffer: 4 * 1024 * 1024 })
    return await readFile(output)
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

export async function mediaToSticker(buf, kind, mimetype = '') {
  if (kind === 'video' || mimetype === 'image/gif')
    return videoToSticker(buf, mimetype === 'image/gif' ? 'gif' : 'mp4')
  return imageToSticker(buf)
}
