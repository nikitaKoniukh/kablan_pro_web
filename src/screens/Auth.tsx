import { FolderKanban } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { LANGUAGES } from '../domain/enums'
import { Button, Card } from '../ui/primitives'
import { cn } from '../lib/cn'

function signInErrorKey(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  const message = error instanceof Error ? error.message : ''
  if (code === 'auth/unauthorized-domain' || message.includes('auth/unauthorized-domain')) {
    return 'web.authUnauthorizedDomain'
  }
  return 'web.authFailed'
}

export function AuthScreen() {
  const { t } = useTranslation()
  const { signIn, setError, prefs, setPrefs } = useStore()
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center p-6">
      <Card className="flex flex-col gap-3 p-7">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand text-white"><FolderKanban className="h-5 w-5" /></span>
        <h1 className="m-0 text-3xl font-semibold tracking-tight">{t('web.signInTitle')}</h1>
        <p className="text-muted">{t('web.signInSubtitle')}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('web.languageSwitcher')}>
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              className={cn('min-h-11 rounded-full px-3 text-sm font-semibold', prefs.languageCode === item.code ? 'bg-brand text-white' : 'bg-[#EEF1F6] text-ink')}
              onClick={() => setPrefs({ languageCode: item.code })}
            >
              {item.code === 'he' ? 'עברית' : item.code === 'en' ? 'EN' : 'RU'}
            </button>
          ))}
        </div>
        <Button type="button" onClick={() => signIn().catch((err: unknown) => setError(t(signInErrorKey(err))))}>
          {t('web.signInGoogle')}
        </Button>
        <p className="text-sm text-muted">
          <Link to="/privacy">{t('web.privacy')}</Link> · <Link to="/terms">{t('web.terms')}</Link> · <Link to="/support">{t('web.support')}</Link>
        </p>
      </Card>
    </div>
  )
}
