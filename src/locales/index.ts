import { createI18n } from 'vue-i18n'
import en from './en'
import zhCN from './zh-CN'

// 从localStorage获取保存的语言，默认英语
const savedLanguage = localStorage.getItem('language') || 'en'

const i18n = createI18n({
  legacy: false,
  locale: savedLanguage,
  fallbackLocale: 'en',
  messages: {
    en,
    'zh-CN': zhCN,
  },
})

export default i18n
