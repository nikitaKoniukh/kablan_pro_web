import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { LanguageCode } from '../domain/types'

type LegalCopy = {
  privacyTitle: string
  termsTitle: string
  supportTitle: string
  deleteTitle: string
  privacyIntro: string
  dataWeStore: string
  dataWeStoreBody: string
  whereDataLives: string
  whereDataLivesBody: string
  whatWeDoNot: string
  whatWeDoNotBody: string
  yourChoices: string
  yourChoicesBody: string
  contact: string
  contactBody: string
  termsIntro: string
  theService: string
  theServiceBody: string
  responsibilities: string
  responsibilitiesBody: string
  availability: string
  availabilityBody: string
  liability: string
  liabilityBody: string
  supportIntro: string
  signIn: string
  signInBody: string
  access: string
  accessBody: string
  receipts: string
  receiptsBody: string
  deleteAccount: string
  deleteAccountBody: string
  productSite: string
  deleteIntro: string
  deleteStep1: string
  deleteStep2: string
  deleteStep3: string
  deleteBody: string
}

const COPY: Record<LanguageCode, LegalCopy> = {
  en: {
    privacyTitle: 'Privacy Policy',
    termsTitle: 'Terms of Use',
    supportTitle: 'Support',
    deleteTitle: 'Delete account',
    privacyIntro: 'KablanPro Web is a contractor cash-flow app. This policy describes the web app only.',
    dataWeStore: 'Data we store',
    dataWeStoreBody: 'When you sign in with Google, we store your Firebase user id and the records you create: projects, expenses, invoices, clients, workers, and optional receipt images. Language, currency, and reminder toggles stay on this device.',
    whereDataLives: 'Where data lives',
    whereDataLivesBody: 'Cloud records are stored in Google Firebase under your account. Receipt images are stored in Firebase Storage. The Android app can read the same records when you sign in with the same Google account.',
    whatWeDoNot: 'What we do not do',
    whatWeDoNotBody: 'The web app does not sell personal data, does not use advertising trackers, and does not process App Store or Google Play purchases. Receipt text recognition runs in your browser.',
    yourChoices: 'Your choices',
    yourChoicesBody: 'You can export a JSON file from Settings, sign out, or delete your account. Deleting the account removes your Firestore records, receipt files, and sign-in.',
    contact: 'Contact',
    contactBody: 'Questions: use the Support page.',
    termsIntro: 'By using KablanPro Web you agree to these terms.',
    theService: 'The service',
    theServiceBody: 'The web app lets a signed-in contractor track projects, expenses, invoices, clients, and workers. Every signed-in user has full access. There is no paid web subscription.',
    responsibilities: 'Your responsibilities',
    responsibilitiesBody: 'You are responsible for the accuracy of the records you enter and for keeping your Google account secure. Do not upload unlawful content.',
    availability: 'Availability',
    availabilityBody: 'The service is provided as-is. Cloud sync depends on Firebase and your network. We may change or stop the web app.',
    liability: 'Limitation of liability',
    liabilityBody: 'KablanPro Web is a record-keeping tool. It is not accounting, tax, or legal advice. To the extent allowed by law, the developer is not liable for lost profits or data arising from use of the app.',
    supportIntro: 'KablanPro Web help',
    signIn: 'Sign-in',
    signInBody: 'Use the same Google account as the Android app to see shared cloud records. The web app cannot open iOS iCloud data.',
    access: 'Access',
    accessBody: 'Every signed-in user can create unlimited projects, workers, expenses, invoices, and clients, and can use OCR, export, and analytics.',
    receipts: 'Receipts',
    receiptsBody: 'Scan Invoice reads a photo or PDF in the browser. Hebrew OCR can be weaker than a phone scanner; always review the extracted amount before saving.',
    deleteAccount: 'Delete account',
    deleteAccountBody: 'Settings → Delete Account removes your cloud data. Details:',
    productSite: 'Product site',
    deleteIntro: 'You can delete your KablanPro Web account from inside the app:',
    deleteStep1: 'Sign in with Google.',
    deleteStep2: 'Open Settings.',
    deleteStep3: 'Choose Delete Account and confirm.',
    deleteBody: 'This deletes your Firestore records, receipt images, and Firebase sign-in for this account. Export a JSON file first if you want a copy. Android data for the same Google account is the same cloud data, so deleting the account removes those shared records too.',
  },
  he: {
    privacyTitle: 'מדיניות פרטיות',
    termsTitle: 'תנאי שימוש',
    supportTitle: 'תמיכה',
    deleteTitle: 'מחיקת חשבון',
    privacyIntro: 'KablanPro Web היא אפליקציית תזרים מזומנים לקבלנים. מדיניות זו מתארת את אפליקציית הרשת בלבד.',
    dataWeStore: 'המידע שאנחנו שומרים',
    dataWeStoreBody: 'כשאתם מתחברים עם Google, אנחנו שומרים את מזהה המשתמש ב-Firebase ואת הרשומות שאתם יוצרים: פרויקטים, הוצאות, חשבוניות, לקוחות, עובדים ותמונות קבלה אופציונליות. שפה, מטבע והגדרות תזכורת נשארים במכשיר זה.',
    whereDataLives: 'איפה המידע נשמר',
    whereDataLivesBody: 'רשומות הענן נשמרות ב-Google Firebase תחת החשבון שלכם. תמונות קבלה נשמרות ב-Firebase Storage. אפליקציית Android יכולה לקרוא את אותן רשומות כשמתחברים עם אותו חשבון Google.',
    whatWeDoNot: 'מה אנחנו לא עושים',
    whatWeDoNotBody: 'אפליקציית הרשת לא מוכרת מידע אישי, לא משתמשת במעקב פרסומי, ולא מעבדת רכישות מ-App Store או מ-Google Play. זיהוי טקסט בקבלה רץ בדפדפן שלכם.',
    yourChoices: 'הבחירות שלכם',
    yourChoicesBody: 'אפשר לייצא קובץ JSON מההגדרות, להתנתק או למחוק את החשבון. מחיקת החשבון מסירה את רשומות Firestore, קובצי הקבלות וההתחברות.',
    contact: 'יצירת קשר',
    contactBody: 'לשאלות: השתמשו בדף התמיכה.',
    termsIntro: 'השימוש ב-KablanPro Web מהווה הסכמה לתנאים אלה.',
    theService: 'השירות',
    theServiceBody: 'אפליקציית הרשת מאפשרת לקבלן מחובר לעקוב אחרי פרויקטים, הוצאות, חשבוניות, לקוחות ועובדים. לכל משתמש מחובר יש גישה מלאה. אין מנוי רשת בתשלום.',
    responsibilities: 'האחריות שלכם',
    responsibilitiesBody: 'אתם אחראים לדיוק הרשומות שאתם מזינים ולשמירה על חשבון Google שלכם. אין להעלות תוכן לא חוקי.',
    availability: 'זמינות',
    availabilityBody: 'השירות ניתן כפי שהוא. סנכרון הענן תלוי ב-Firebase וברשת שלכם. ייתכן שנשנה או נפסיק את אפליקציית הרשת.',
    liability: 'הגבלת אחריות',
    liabilityBody: 'KablanPro Web הוא כלי לניהול רשומות. הוא אינו ייעוץ חשבונאי, מס או משפטי. במידה שהחוק מתיר, המפתח אינו אחראי לאובדן רווחים או מידע הנובע משימוש באפליקציה.',
    supportIntro: 'עזרה ל-KablanPro Web',
    signIn: 'התחברות',
    signInBody: 'השתמשו באותו חשבון Google כמו באפליקציית Android כדי לראות רשומות ענן משותפות. אפליקציית הרשת לא יכולה לפתוח נתוני iCloud של iOS.',
    access: 'גישה',
    accessBody: 'כל משתמש מחובר יכול ליצור פרויקטים, עובדים, הוצאות, חשבוניות ולקוחות ללא הגבלה, ולהשתמש בזיהוי קבלות, בייצוא ובאנליטיקה.',
    receipts: 'קבלות',
    receiptsBody: 'סריקת חשבונית קוראת תמונה או PDF בדפדפן. זיהוי עברית עשוי להיות חלש יותר מסורק בטלפון; תמיד בדקו את הסכום שחולץ לפני השמירה.',
    deleteAccount: 'מחיקת חשבון',
    deleteAccountBody: 'הגדרות ← מחיקת חשבון מוחקת את נתוני הענן. פרטים:',
    productSite: 'אתר המוצר',
    deleteIntro: 'אפשר למחוק את חשבון KablanPro Web מתוך האפליקציה:',
    deleteStep1: 'התחברו עם Google.',
    deleteStep2: 'פתחו את ההגדרות.',
    deleteStep3: 'בחרו מחיקת חשבון ואשרו.',
    deleteBody: 'פעולה זו מוחקת את רשומות Firestore, תמונות הקבלות וההתחברות ל-Firebase בחשבון זה. ייצאו קובץ JSON קודם אם תרצו עותק. נתוני Android של אותו חשבון Google הם אותם נתוני ענן, ולכן מחיקת החשבון מסירה גם את הרשומות המשותפות.',
  },
  ru: {
    privacyTitle: 'Политика конфиденциальности',
    termsTitle: 'Условия использования',
    supportTitle: 'Поддержка',
    deleteTitle: 'Удаление аккаунта',
    privacyIntro: 'KablanPro Web — приложение учёта денежных потоков для подрядчиков. Эта политика описывает только веб-приложение.',
    dataWeStore: 'Какие данные мы храним',
    dataWeStoreBody: 'Когда вы входите через Google, мы сохраняем идентификатор пользователя Firebase и записи, которые вы создаёте: проекты, расходы, счета, клиентов, работников и необязательные изображения чеков. Язык, валюта и переключатели напоминаний остаются на этом устройстве.',
    whereDataLives: 'Где хранятся данные',
    whereDataLivesBody: 'Облачные записи хранятся в Google Firebase в вашей учётной записи. Изображения чеков хранятся в Firebase Storage. Приложение Android может читать те же записи, если войти с той же учётной записью Google.',
    whatWeDoNot: 'Чего мы не делаем',
    whatWeDoNotBody: 'Веб-приложение не продаёт персональные данные, не использует рекламные трекеры и не обрабатывает покупки App Store или Google Play. Распознавание текста чека выполняется в браузере.',
    yourChoices: 'Ваши возможности',
    yourChoicesBody: 'Вы можете экспортировать JSON-файл из Настроек, выйти или удалить аккаунт. Удаление аккаунта убирает записи Firestore, файлы чеков и вход.',
    contact: 'Контакты',
    contactBody: 'Вопросы: используйте страницу поддержки.',
    termsIntro: 'Используя KablanPro Web, вы соглашаетесь с этими условиями.',
    theService: 'Сервис',
    theServiceBody: 'Веб-приложение позволяет вошедшему подрядчику вести проекты, расходы, счета, клиентов и работников. У каждого вошедшего пользователя полный доступ. Платной веб-подписки нет.',
    responsibilities: 'Ваши обязанности',
    responsibilitiesBody: 'Вы отвечаете за точность введённых записей и за безопасность своей учётной записи Google. Не загружайте незаконный контент.',
    availability: 'Доступность',
    availabilityBody: 'Сервис предоставляется как есть. Облачная синхронизация зависит от Firebase и вашей сети. Мы можем изменить или остановить веб-приложение.',
    liability: 'Ограничение ответственности',
    liabilityBody: 'KablanPro Web — инструмент учёта. Это не бухгалтерская, налоговая или юридическая консультация. В пределах, допускаемых законом, разработчик не несёт ответственности за упущенную прибыль или потерю данных из-за использования приложения.',
    supportIntro: 'Справка по KablanPro Web',
    signIn: 'Вход',
    signInBody: 'Используйте ту же учётную запись Google, что и в приложении Android, чтобы видеть общие облачные записи. Веб-приложение не может открыть данные iCloud с iOS.',
    access: 'Доступ',
    accessBody: 'Каждый вошедший пользователь может создавать неограниченное число проектов, работников, расходов, счетов и клиентов и пользоваться распознаванием чеков, экспортом и аналитикой.',
    receipts: 'Чеки',
    receiptsBody: 'Сканирование счёта читает фото или PDF в браузере. Распознавание иврита может быть слабее, чем у сканера телефона; всегда проверяйте извлечённую сумму перед сохранением.',
    deleteAccount: 'Удаление аккаунта',
    deleteAccountBody: 'Настройки → Удалить аккаунт удаляет облачные данные. Подробнее:',
    productSite: 'Сайт продукта',
    deleteIntro: 'Удалить аккаунт KablanPro Web можно из приложения:',
    deleteStep1: 'Войдите через Google.',
    deleteStep2: 'Откройте Настройки.',
    deleteStep3: 'Выберите Удалить аккаунт и подтвердите.',
    deleteBody: 'Это удаляет записи Firestore, изображения чеков и вход Firebase для этой учётной записи. Сначала экспортируйте JSON, если нужна копия. Данные Android той же учётной записи Google — это те же облачные данные, поэтому удаление аккаунта удаляет и общие записи.',
  },
}

function useLegalCopy(): LegalCopy {
  const { i18n } = useTranslation()
  const language = i18n.language === 'he' || i18n.language === 'ru' ? i18n.language : 'en'
  return COPY[language]
}

function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const { i18n, t } = useTranslation()
  const Icon = i18n.dir() === 'rtl' ? ChevronRight : ChevronLeft
  return (
    <article className="legal-copy mx-auto max-w-3xl px-6 py-10 text-start">
      <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
        <p>
          <Link className="inline-flex min-h-11 items-center gap-1 font-semibold" to="/">
            <Icon className="h-4 w-4" />
            {t('onboarding.back')}
          </Link>
        </p>
        <h1>{title}</h1>
        <p className="text-muted">{t('web.legalUpdated')}</p>
        {children}
      </div>
    </article>
  )
}

export function PrivacyPage() {
  const copy = useLegalCopy()
  return (
    <LegalPage title={copy.privacyTitle}>
      <p>{copy.privacyIntro}</p>
      <h2>{copy.dataWeStore}</h2>
      <p>{copy.dataWeStoreBody}</p>
      <h2>{copy.whereDataLives}</h2>
      <p>{copy.whereDataLivesBody}</p>
      <h2>{copy.whatWeDoNot}</h2>
      <p>{copy.whatWeDoNotBody}</p>
      <h2>{copy.yourChoices}</h2>
      <p>{copy.yourChoicesBody}</p>
      <h2>{copy.contact}</h2>
      <p>{copy.contactBody}</p>
    </LegalPage>
  )
}

export function TermsPage() {
  const copy = useLegalCopy()
  return (
    <LegalPage title={copy.termsTitle}>
      <p>{copy.termsIntro}</p>
      <h2>{copy.theService}</h2>
      <p>{copy.theServiceBody}</p>
      <h2>{copy.responsibilities}</h2>
      <p>{copy.responsibilitiesBody}</p>
      <h2>{copy.availability}</h2>
      <p>{copy.availabilityBody}</p>
      <h2>{copy.liability}</h2>
      <p>{copy.liabilityBody}</p>
    </LegalPage>
  )
}

export function SupportPage() {
  const copy = useLegalCopy()
  return (
    <LegalPage title={copy.supportTitle}>
      <p>{copy.supportIntro}</p>
      <h2>{copy.signIn}</h2>
      <p>{copy.signInBody}</p>
      <h2>{copy.access}</h2>
      <p>{copy.accessBody}</p>
      <h2>{copy.receipts}</h2>
      <p>{copy.receiptsBody}</p>
      <h2>{copy.deleteAccount}</h2>
      <p>{copy.deleteAccountBody} <Link to="/delete-account">{copy.deleteTitle}</Link></p>
      <p>{copy.productSite}: <a href="https://nikitakoniukh.github.io/KablanProIos">KablanPro</a></p>
    </LegalPage>
  )
}

export function DeleteAccountPage() {
  const copy = useLegalCopy()
  return (
    <LegalPage title={copy.deleteTitle}>
      <p>{copy.deleteIntro}</p>
      <ol>
        <li>{copy.deleteStep1}</li>
        <li>{copy.deleteStep2}</li>
        <li>{copy.deleteStep3}</li>
      </ol>
      <p>{copy.deleteBody}</p>
    </LegalPage>
  )
}
