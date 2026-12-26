import type { AppData, LanguageCode } from '../domain/types'

function monthStamp(offset: number, day = 8): number {
  const date = new Date()
  date.setMonth(date.getMonth() + offset, day)
  date.setHours(10, 0, 0, 0)
  return date.getTime()
}

export function previewData(language: LanguageCode): AppData {
  const he = language === 'he'
  const ru = language === 'ru'
  const names = he
    ? { p1: 'שיפוץ דירה מודרנית', c1: 'שרה לוי', p2: 'שיפוץ מרפסת יוקרתית', c2: 'יוסי ומירב כהן', p3: 'בניית משרד עכשווי', c3: 'טקפלו בע״מ' }
    : ru
      ? { p1: 'Ремонт современной квартиры', c1: 'Сара Леви', p2: 'Ремонт роскошного балкона', c2: 'Йоси и Меирав Коэн', p3: 'Современный офис', c3: 'TechFlow Ltd' }
      : { p1: 'Modern Apartment Renovation', c1: 'Sarah Levi', p2: 'Luxury Balcony Remodel', c2: 'Yossi & Meirav Cohen', p3: 'Contemporary Office Build', c3: 'TechFlow Ltd' }

  return {
    clients: [
      { id: 'c1', name: names.c1, email: 'sarah@example.com', phone: '050-1111111', address: null, notes: null, lastModified: monthStamp(-2) },
      { id: 'c2', name: names.c2, email: 'yossi@example.com', phone: '050-2222222', address: null, notes: null, lastModified: monthStamp(-2) },
      { id: 'c3', name: names.c3, email: 'office@example.com', phone: '03-3333333', address: null, notes: null, lastModified: monthStamp(-1) },
    ],
    projects: [
      { id: 'p1', name: names.p1, clientName: names.c1, budget: 120000, createdDate: monthStamp(-8), endDate: monthStamp(2), isActive: true, notes: '', lastModified: monthStamp(0) },
      { id: 'p2', name: names.p2, clientName: names.c2, budget: 150000, createdDate: monthStamp(-6), endDate: monthStamp(3), isActive: true, notes: '', lastModified: monthStamp(0) },
      { id: 'p3', name: names.p3, clientName: names.c3, budget: 250000, createdDate: monthStamp(-4), endDate: monthStamp(4), isActive: true, notes: '', lastModified: monthStamp(0) },
    ],
    workers: [
      { id: 'w1', workerName: he ? 'דוד מזרחי' : ru ? 'Давид Мизрахи' : 'David Mizrahi', laborType: 'DAILY', hourlyRate: null, dailyRate: 850, contractPrice: null, notes: null, createdDate: monthStamp(-5), lastModified: monthStamp(0) },
    ],
    expenses: [
      { id: 'e1', category: 'MATERIALS', amount: 18500, descriptionText: he ? 'ריצוף ודבק' : 'Tiles and adhesive', date: monthStamp(-5, 4), projectId: 'p1', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-5) },
      { id: 'e2', category: 'LABOR', amount: 12400, descriptionText: he ? 'עבודת צוות' : 'Crew labor', date: monthStamp(-4, 12), projectId: 'p1', workerId: 'w1', unitsWorked: 8, laborTypeSnapshot: 'DAILY', notes: null, receiptImageUri: null, lastModified: monthStamp(-4) },
      { id: 'e3', category: 'EQUIPMENT', amount: 9800, descriptionText: he ? 'השכרת פיגומים' : 'Scaffold rental', date: monthStamp(-3, 9), projectId: 'p2', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-3) },
      { id: 'e4', category: 'MATERIALS', amount: 22100, descriptionText: he ? 'זכוכית ומעקה' : 'Glass and railing', date: monthStamp(-2, 6), projectId: 'p2', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-2) },
      { id: 'e5', category: 'MATERIALS', amount: 31200, descriptionText: he ? 'מחיצות זכוכית' : 'Glass partitions', date: monthStamp(-1, 11), projectId: 'p3', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-1) },
      { id: 'e6', category: 'MISC', amount: 4300, descriptionText: he ? 'פינוי פסולת' : 'Waste removal', date: monthStamp(0, 3), projectId: 'p1', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(0) },
      { id: 'e7', category: 'LABOR', amount: 7600, descriptionText: he ? 'חשמלאי' : 'Electrician', date: monthStamp(0, 7), projectId: 'p3', workerId: 'w1', unitsWorked: 6, laborTypeSnapshot: 'DAILY', notes: null, receiptImageUri: null, lastModified: monthStamp(0) },
      { id: 'e8', category: 'MATERIALS', amount: -1800, descriptionText: he ? 'החזרת ריצוף' : ru ? 'Возврат плитки' : 'Tile return', date: monthStamp(0, 5), projectId: 'p1', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(0) },
      { id: 'e9', category: 'LABOR', amount: -850, descriptionText: he ? 'דוד מזרחי' : ru ? 'Давид Мизрахи' : 'David Mizrahi', date: monthStamp(0, 8), projectId: 'p1', workerId: 'w1', unitsWorked: 1, laborTypeSnapshot: 'DAILY', notes: null, receiptImageUri: null, lastModified: monthStamp(0) },
    ],
    invoices: [
      { id: 'i1', amount: 42000, dueDate: monthStamp(-4, 20), isPaid: true, clientName: names.c1, createdDate: monthStamp(-5, 2), projectId: 'p1', lastModified: monthStamp(-4) },
      { id: 'i2', amount: 38000, dueDate: monthStamp(-2, 18), isPaid: true, clientName: names.c1, createdDate: monthStamp(-3, 5), projectId: 'p1', lastModified: monthStamp(-2) },
      { id: 'i3', amount: 51000, dueDate: monthStamp(-1, 15), isPaid: true, clientName: names.c2, createdDate: monthStamp(-2, 3), projectId: 'p2', lastModified: monthStamp(-1) },
      { id: 'i4', amount: 64000, dueDate: monthStamp(0, 22), isPaid: true, clientName: names.c3, createdDate: monthStamp(-1, 8), projectId: 'p3', lastModified: monthStamp(0) },
      { id: 'i5', amount: 28000, dueDate: monthStamp(1, 10), isPaid: false, clientName: names.c2, createdDate: monthStamp(0, 2), projectId: 'p2', lastModified: monthStamp(0) },
      { id: 'i6', amount: 19000, dueDate: monthStamp(-1, 1), isPaid: false, clientName: names.c3, createdDate: monthStamp(-2, 14), projectId: 'p3', lastModified: monthStamp(-1) },
      { id: 'i7', amount: -4500, dueDate: monthStamp(-1, 8), isPaid: true, clientName: names.c1, createdDate: monthStamp(-1, 6), projectId: 'p1', lastModified: monthStamp(-1) },
      { id: 'i8', amount: -2200, dueDate: monthStamp(-2, 4), isPaid: false, clientName: names.c2, createdDate: monthStamp(-2, 2), projectId: 'p2', lastModified: monthStamp(-2) },
    ],
  }
}

let language: LanguageCode = 'he'
let data = previewData(language)
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function getPreviewData(): AppData {
  return data
}

export function subscribePreviewData(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setPreviewLanguage(next: LanguageCode) {
  if (next === language) return
  language = next
  data = previewData(language)
  emit()
}

export function updatePreviewData(mutator: (current: AppData) => AppData) {
  data = mutator(data)
  emit()
}
