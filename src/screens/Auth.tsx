import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { FolderIcon } from '../ui/icons'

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
  const { signIn, setError } = useStore()
  return (
    <div className="auth">
      <div className="auth-card stack">
        <span className="brand-mark"><FolderIcon /></span>
        <h1>{t('web.signInTitle')}</h1>
        <p className="muted">{t('web.signInSubtitle')}</p>
        <button className="primary-btn" type="button" onClick={() => signIn().catch((err: unknown) => setError(t(signInErrorKey(err))))}>
          {t('web.signInGoogle')}
        </button>
        <p className="muted">
          <Link to="/privacy">{t('web.privacy')}</Link> · <Link to="/terms">{t('web.terms')}</Link> · <Link to="/support">{t('web.support')}</Link>
        </p>
      </div>
    </div>
  )
}
