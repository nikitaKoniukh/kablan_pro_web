import { ReceiptIcon } from './icons'

const PALETTES = [
  ['#E7EDF8', '#B7C6E4', '#3D4FE0', '#F7F9FC'],
  ['#E5F2EC', '#9CC7B2', '#0F8A62', '#F4FAF7'],
  ['#F3EBE4', '#D2B59A', '#8C6A4F', '#FBF7F3'],
  ['#ECEAF6', '#B7B0D4', '#5B677A', '#F7F6FB'],
]

function hash(value: string): number {
  let result = 0
  for (const char of value) result = (result * 33 + char.charCodeAt(0)) >>> 0
  return result
}

export function ProjectCover({ id, title }: { id: string; title: string }) {
  const seed = hash(id || title)
  const [sky, glass, ink, floor] = PALETTES[seed % PALETTES.length]
  const variant = seed % 3
  return (
    <svg className="cover" viewBox="0 0 96 72" role="img" aria-label={title}>
      <rect width="96" height="72" rx="8" fill={sky} />
      <rect x="0" y="54" width="96" height="18" fill={floor} />
      {variant === 0 ? (
        <>
          <rect x="18" y="16" width="28" height="42" fill={glass} />
          <rect x="50" y="28" width="26" height="30" fill="#fff" />
          {Array.from({ length: 8 }, (_, index) => (
            <rect key={index} x={22 + (index % 2) * 12} y={20 + Math.floor(index / 2) * 8} width="7" height="5" fill="#fff" opacity="0.85" />
          ))}
          <rect x="54" y="34" width="18" height="10" fill={ink} opacity="0.25" />
        </>
      ) : null}
      {variant === 1 ? (
        <>
          <rect x="14" y="22" width="40" height="36" fill="#fff" />
          <rect x="58" y="34" width="24" height="24" fill={glass} />
          <path d="M14 22h40l-6-8H20z" fill={ink} opacity="0.35" />
          <rect x="22" y="30" width="12" height="10" fill={sky} />
          <rect x="38" y="30" width="10" height="16" fill={glass} />
          <path d="M58 40h24" stroke={ink} strokeWidth="1.5" />
        </>
      ) : null}
      {variant === 2 ? (
        <>
          <rect x="12" y="26" width="72" height="32" fill="#fff" />
          <rect x="12" y="20" width="72" height="8" fill={glass} />
          {Array.from({ length: 5 }, (_, index) => (
            <rect key={index} x={18 + index * 13} y="32" width="8" height="18" fill={sky} />
          ))}
          <rect x="40" y="40" width="14" height="18" fill={ink} opacity="0.2" />
        </>
      ) : null}
    </svg>
  )
}

export function Initials({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const second = parts.length > 1 ? parts[1]?.[0] ?? '' : parts[0]?.[1] ?? ''
  const letters = `${first}${second}`.toLocaleUpperCase() || '?'
  return <span className="avatar" aria-hidden="true">{letters}</span>
}

export function ReceiptThumb({ src, alt }: { src: string | null | undefined; alt: string }) {
  if (src) return <img className="receipt-thumb" src={src} alt={alt} />
  return (
    <span className="receipt-thumb receipt-placeholder" aria-hidden="true">
      <ReceiptIcon />
    </span>
  )
}

export function utilColor(utilization: number): string {
  return utilization >= 80 ? 'var(--expense)' : 'var(--accent)'
}
