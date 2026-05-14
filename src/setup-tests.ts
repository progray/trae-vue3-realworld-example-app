import { createI18n } from 'vue-i18n'
import { configure } from '@testing-library/vue'
import en from './locales/en'
import '@testing-library/jest-dom/vitest'

// 设置测试环境的i18n
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: {
    en,
  },
})

// 全局配置测试库
configure({
  global: {
    plugins: [i18n],
  },
})

// https://github.com/mswjs/msw/issues/1415#issuecomment-1650562700
location.href = 'https://api.realworld.show/'
