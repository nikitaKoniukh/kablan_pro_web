import { parseInvoiceLines, type ScannedInvoiceData } from '../domain/ocrParser'

export async function extractTextFromFile(file: File): Promise<string[]> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return extractPdfLines(file)
  }
  return ocrImage(file)
}

export async function scanFile(file: File): Promise<{ data: ScannedInvoiceData; previewUrl: string; jpeg: Blob }> {
  const lines = await extractTextFromFile(file)
  const jpeg = await fileToJpeg(file)
  return {
    data: parseInvoiceLines(lines),
    previewUrl: URL.createObjectURL(jpeg),
    jpeg,
  }
}

async function extractPdfLines(file: File): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const textLines: string[] = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .trim()
    if (pageText) textLines.push(...pageText.split(/\n+/).map((line) => line.trim()).filter(Boolean))
  }
  if (textLines.length > 5) return textLines

  const ocrLines: string[] = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const context = canvas.getContext('2d')
    if (!context) continue
    await page.render({ canvasContext: context, viewport, canvas }).promise
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (blob) ocrLines.push(...(await ocrImage(blob)))
  }
  return ocrLines
}

async function ocrImage(source: Blob): Promise<string[]> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(['eng', 'heb', 'rus'])
  try {
    const result = await worker.recognize(source)
    return result.data.text.split(/\n+/).map((line) => line.trim()).filter(Boolean)
  } finally {
    await worker.terminate()
  }
}

async function fileToJpeg(file: File): Promise<Blob> {
  if (file.type.startsWith('image/')) {
    const bitmap = await createImageBitmap(file)
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    context?.drawImage(bitmap, 0, 0)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.7))
    return blob ?? file
  }
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: 2 })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  const context = canvas.getContext('2d')
  if (context) await page.render({ canvasContext: context, viewport, canvas }).promise
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.7))
  return blob ?? file
}
