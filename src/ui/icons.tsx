import type { ReactNode, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function Svg({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {children}
    </svg>
  )
}

export function FolderIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.2l1.6 1.8h8.2a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10z" />
    </Svg>
  )
}

export function ExpensesIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3.5" y="6" width="17" height="12.5" rx="2" />
      <path d="M3.5 10h17" />
      <path d="M7 14.5h4" />
    </Svg>
  )
}

export function InvoiceIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 3.5h7.2L19 8.2V20.5H7z" />
      <path d="M14 3.5V8.5h5" />
      <path d="M10 12.5h6M10 16h6" />
    </Svg>
  )
}

export function LaborIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="2.4" />
      <path d="M6.5 19.5v-1.2a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v1.2" />
    </Svg>
  )
}

export function ClientsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="9" r="2.2" />
      <circle cx="16" cy="9.5" r="1.8" />
      <path d="M4.8 18.5v-.8a3.4 3.4 0 0 1 3.4-3.4H11a3.4 3.4 0 0 1 3.2 2.2" />
      <path d="M14 14.4a2.8 2.8 0 0 1 2.6-1.6h.6a2.8 2.8 0 0 1 2.8 2.8v.9" />
    </Svg>
  )
}

export function AnalyticsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.5 19.5h15" />
      <path d="M7 16.5v-4" />
      <path d="M12 16.5V8" />
      <path d="M17 16.5v-6" />
    </Svg>
  )
}

export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6.1 6.1l1.6 1.6M16.3 16.3l1.6 1.6M17.9 6.1l-1.6 1.6M7.7 16.3l-1.6 1.6" />
    </Svg>
  )
}

export function MoreIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="6" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="18" cy="12" r="1" />
    </Svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </Svg>
  )
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="5.5" />
      <path d="M15.5 15.5L20 20" />
    </Svg>
  )
}

export function ScanIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 4.5H5.2A1.7 1.7 0 0 0 3.5 6.2V8" />
      <path d="M17 4.5h1.8a1.7 1.7 0 0 1 1.7 1.7V8" />
      <path d="M7 19.5H5.2a1.7 1.7 0 0 1-1.7-1.7V16" />
      <path d="M17 19.5h1.8a1.7 1.7 0 0 0 1.7-1.7V16" />
      <path d="M4 12h16" />
    </Svg>
  )
}

export function FilterIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6h16l-6 7.2V19l-4-2v-3.8z" />
    </Svg>
  )
}

export function ChevronIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 6l6 6-6 6" />
    </Svg>
  )
}

export function ReceiptIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 3.5h10v17l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2z" />
      <path d="M9.5 8h5M9.5 11.5h5M9.5 15h3" />
    </Svg>
  )
}
