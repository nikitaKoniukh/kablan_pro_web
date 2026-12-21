export interface ScannedInvoiceData {
  amount: number | null
  date: number | null
  description: string
}

const TOTAL_KEYWORDS = [
  'סה"כ לתשלום',
  'סכום לתשלום',
  'לתשלום',
  'סה"כ מחיר',
  'מחיר אחרי הנחה',
  'מחיר כולל',
  'итого к оплате',
  'к оплате',
  'итого',
  'total due',
  'amount due',
  'balance due',
  'grand total',
  'amount payable',
  'pay this amount',
  'total',
]

const SUBTOTAL_KEYWORDS = [
  'מע"מ',
  'הנחה כוללת',
  'פקדון',
  'הפרש עיגול',
  'ндс',
  'налог',
  'vat',
  'tax',
  'discount',
  'subtotal',
]

export function normalizeQuotes(value: string): string {
  return value
    .replaceAll('\u05F4', '"')
    .replaceAll('\u201C', '"')
    .replaceAll('\u201D', '"')
    .replaceAll('\u2033', '"')
    .replaceAll('\uFF02', '"')
}

export function parseInvoiceLines(lines: string[]): ScannedInvoiceData {
  const normalized = lines.map(normalizeQuotes)
  let date: number | null = null
  const descriptionCandidates: string[] = []

  for (const line of normalized) {
    if (date == null) date = extractDate(line)
    const trimmed = line.trim()
    if (trimmed.length >= 3 && trimmed.length <= 80 && !isNumericLine(trimmed)) {
      descriptionCandidates.push(trimmed)
    }
  }

  return {
    amount: extractTotalAmount(normalized),
    date,
    description: bestDescription(descriptionCandidates),
  }
}

function isSubTotal(line: string): boolean {
  if (line.includes('מחיר אחרי הנחה')) return false
  const lower = line.toLowerCase()
  return SUBTOTAL_KEYWORDS.some((keyword) => lower.includes(keyword.toLowerCase()))
}

export function extractTotalAmount(lines: string[]): number | null {
  for (const keyword of TOTAL_KEYWORDS) {
    const kLower = keyword.toLowerCase()
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index]
      if (isSubTotal(line) || !line.toLowerCase().includes(kLower)) continue
      const sameLine = extractAmount(line)
      if (sameLine != null) return sameLine
      const lookAhead = Math.min(index + 4, lines.length)
      for (let next = index + 1; next < lookAhead; next += 1) {
        if (isSubTotal(lines[next])) continue
        const amount = extractAmount(lines[next])
        if (amount != null) return amount
      }
    }
  }

  for (const line of lines) {
    if (isSubTotal(line)) continue
    if (line.includes('ש"ח') || line.includes('ש"כ') || line.includes('ש׳׳ח')) {
      const amount = extractAmount(line)
      if (amount != null) return amount
    }
  }

  for (const line of lines) {
    if (isSubTotal(line)) continue
    if (['₪', '$', '€', '£'].some((symbol) => line.includes(symbol))) {
      const amount = extractAmount(line, true)
      if (amount != null) return amount
    }
  }

  const decimals = lines.filter((line) => !isSubTotal(line)).map((line) => extractAmount(line, true)).filter((value): value is number => value != null)
  if (decimals.length) return Math.max(...decimals)

  const fallback = lines.map((line) => extractAmount(line)).filter((value): value is number => value != null && value < 1_000_000)
  return fallback.length ? Math.max(...fallback) : null
}

export function extractAmount(line: string, requireDecimal = false): number | null {
  const cleaned = line
    .replaceAll('ש"ח', '')
    .replaceAll('ש׳׳ח', '')
    .replaceAll('שח', '')
    .replace(/(\d)\s+\./g, '$1.')
    .replace(/\.\s+(\d)/g, '.$1')
    .replace(/(\d)\s(\d{3})\b/g, '$1$2')

  const pattern = /(?:[$€£₪]|USD|EUR|GBP|ILS)?\s*(\d{1,3}(?:[,]\d{3})*(?:\.\d{1,2})?|\d+\.\d{1,2}|\d{3,})(?!\d)/gi
  let best: number | null = null
  for (const match of cleaned.matchAll(pattern)) {
    const numberString = match[1].replaceAll(',', '').replaceAll(' ', '')
    const value = Number(numberString)
    if (!Number.isFinite(value) || value <= 0 || value >= 1_000_000) continue
    if (requireDecimal && !numberString.includes('.')) continue
    if (best == null || value > best) best = value
  }
  return best
}

export function extractDate(line: string): number | null {
  const stripped = line.replace(/[א-ת ]+:\s*/g, '').trim()
  const datePattern = /\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b/
  for (const source of [stripped, line]) {
    const match = source.match(datePattern)
    if (!match) continue
    const parsed = parseDateToken(match[0])
    if (parsed != null) return parsed
  }
  return null
}

function parseDateToken(token: string): number | null {
  const parts = token.split(/[-/.]/).map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null
  const [a, b, c] = parts
  const candidates: Array<[number, number, number]> = []
  if (String(a).length === 4) candidates.push([a, b, c])
  else {
    const year = c < 100 ? 2000 + c : c
    candidates.push([year, b, a]) // dd/MM
    candidates.push([year, a, b]) // MM/dd
  }
  for (const [year, month, day] of candidates) {
    const date = new Date(Date.UTC(year, month - 1, day))
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      return date.getTime()
    }
  }
  return null
}

export function isNumericLine(line: string): boolean {
  const stripped = line.replace(/[$€£₪,.\-\s]/g, '')
  return stripped.length > 0 && [...stripped].every((char) => char >= '0' && char <= '9')
}

export function bestDescription(candidates: string[]): string {
  const keywords: Array<[string, number]> = [
    ['חשבונית מס מרכזת', 10],
    ['חשבונית מס', 8],
    ['חשבונית', 5],
    ['קבלה', 5],
    ['שירותים', 3],
    ['חומרים', 3],
    ['עבודה', 3],
    ['אספקת', 3],
    ['invoice', 5],
    ['receipt', 5],
    ['bill', 3],
    ['services', 3],
    ['materials', 3],
    ['labor', 3],
    ['счёт', 5],
    ['квитанция', 5],
    ['услуги', 3],
    ['материалы', 3],
  ]
  const scored = candidates.map((line) => {
    const lower = line.toLowerCase()
    let score = keywords.reduce((sum, [keyword, weight]) => sum + (lower.includes(keyword.toLowerCase()) ? weight : 0), 0)
    if (/[א-ת].*[-–]\s*[A-Za-z0-9]/.test(line)) score += 5
    if (line.length > 5) score += 1
    return { line, score }
  })
  scored.sort((a, b) => b.score - a.score)
  return scored[0]?.line ?? candidates[0] ?? ''
}

export function guessCategoryFromDescription(description: string): 'LABOR' | 'MATERIALS' | 'EQUIPMENT' | 'MISC' {
  const lower = description.toLowerCase()
  if (lower.includes('labor') || lower.includes('worker') || lower.includes('wages')) return 'LABOR'
  if (lower.includes('material') || lower.includes('lumber') || lower.includes('supply') || lower.includes('supplies')) return 'MATERIALS'
  if (lower.includes('equipment') || lower.includes('rental') || lower.includes('tool')) return 'EQUIPMENT'
  return 'MISC'
}
