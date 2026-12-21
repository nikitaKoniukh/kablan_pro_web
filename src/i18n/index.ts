import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import he from './he.json'
import ru from './ru.json'
import { webStrings } from './web'

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: { ...en, ...webStrings.en } },
    he: { translation: { ...he, ...webStrings.he } },
    ru: { translation: { ...ru, ...webStrings.ru } },
  },
  lng: 'he',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  keySeparator: false,
  nsSeparator: false,
  returnNull: false,
})

export default i18n
