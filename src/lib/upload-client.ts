'use client'

export interface UploadedMediaResult {
  secureUrl: string
  publicId: string
  width?: number
  height?: number
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_VIDEO_BYTES = 30 * 1024 * 1024

export function validateMediaFile(
  file: File,
  options: { allowVideo?: boolean } = {}
): string | null {
  const isImage = file.type.startsWith('image/')
  const isVideo = file.type.startsWith('video/')

  if (!isImage && !(options.allowVideo && isVideo)) {
    return options.allowVideo
      ? 'Format file harus berupa gambar (JPG/PNG/WEBP) atau video (MP4/WEBM).'
      : 'Format file harus berupa gambar (JPG, PNG, WEBP).'
  }

  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
  if (file.size > maxBytes) {
    return isVideo
      ? 'Ukuran video maksimal 30MB.'
      : 'Ukuran gambar maksimal 10MB.'
  }

  return null
}

export async function uploadMediaToCloudinary(
  file: File,
  folder = 'jalur/uploads',
  options: { allowVideo?: boolean } = {}
): Promise<UploadedMediaResult> {
  const validationError = validateMediaFile(file, options)
  if (validationError) {
    throw new Error(validationError)
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  })

  const payload = (await response.json().catch(() => ({}))) as {
    secure_url?: string
    url?: string
    public_id?: string
    width?: number
    height?: number
    error?: string
  }

  if (!response.ok) {
    throw new Error(payload.error || 'Gagal mengunggah gambar ke Cloudinary.')
  }

  const secureUrl = payload.secure_url || payload.url
  if (!secureUrl) {
    throw new Error('Respons upload tidak mengandung URL gambar.')
  }

  return {
    secureUrl,
    publicId: payload.public_id || '',
    width: payload.width,
    height: payload.height,
  }
}

export async function canvasToJpegFile(
  canvas: HTMLCanvasElement,
  filename = 'video-thumb.jpg'
): Promise<File> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.85)
  )

  if (!blob) {
    throw new Error('Gagal membuat thumbnail gambar dari video.')
  }

  return new File([blob], filename, { type: 'image/jpeg' })
}

/**
 * Compresses and resizes an image on the client side using an HTML5 Canvas.
 * Produces a high-quality, lightweight JPEG (typically 20KB - 80KB) to ensure
 * instantaneous upload, zero timeout, and no Vercel payload limit (4.5MB) issues.
 */
export async function compressImageClient(
  file: File,
  maxDimension = 800,
  quality = 0.82
): Promise<{ file: File; dataUrl: string }> {
  if (typeof window === 'undefined') {
    return { file, dataUrl: '' }
  }

  // If not a standard raster image (e.g. gif, svg, video), return as is
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return { file, dataUrl: '' }
  }

  return new Promise((resolve) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      let { width, height } = img

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width)
          width = maxDimension
        } else {
          width = Math.round((width * maxDimension) / height)
          height = maxDimension
        }
      }

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(width, 1)
      canvas.height = Math.max(height, 1)
      const ctx = canvas.getContext('2d')

      if (!ctx) {
        resolve({ file, dataUrl: '' })
        return
      }

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

      const dataUrl = canvas.toDataURL('image/jpeg', quality)

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve({ file, dataUrl })
            return
          }
          const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
            type: 'image/jpeg',
            lastModified: Date.now(),
          })
          resolve({ file: compressedFile, dataUrl })
        },
        'image/jpeg',
        quality
      )
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      resolve({ file, dataUrl: '' })
    }

    img.src = objectUrl
  })
}
