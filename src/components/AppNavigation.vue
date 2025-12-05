<template>
  <nav class="navbar navbar-light">
    <div class="container">
      <AppLink
        class="navbar-brand"
        name="global-feed"
      >
        {{ t('app.name') }}
      </AppLink>

      <ul class="nav navbar-nav pull-xs-right">
        <li
          v-for="link in navLinks"
          :key="link.name"
          class="nav-item"
        >
          <AppLink
            class="nav-link"
            :aria-label="t(link.titleKey)"
            :name="link.name"
            active-class="active"
            :params="link.params"
          >
            <i
              v-if="link.icon"
              :class="link.icon"
            />
            {{ t(link.titleKey) }}
          </AppLink>
        </li>
        <li class="nav-item dropdown">
          <button
            id="languageDropdown"
            type="button"
            class="btn btn-outline-secondary dropdown-toggle"
            aria-expanded="false"
            data-bs-toggle="dropdown"
          >
            {{ currentLanguage === 'en' ? t('language.english') : t('language.chinese') }}
          </button>
          <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="languageDropdown">
            <li><a class="dropdown-item" href="#" @click.prevent="changeLanguage('en')">{{ t('language.english') }}</a></li>
            <li><a class="dropdown-item" href="#" @click.prevent="changeLanguage('zh-CN')">{{ t('language.chinese') }}</a></li>
          </ul>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RouteParams } from 'vue-router'
import { storeToRefs } from 'pinia'
import type { AppRouteNames } from 'src/router'
import { useUserStore } from 'src/store/user'

interface NavLink {
  name: AppRouteNames
  params?: Partial<RouteParams>
  titleKey: string
  icon?: string
  display: 'all' | 'anonym' | 'authorized'
}

const { user } = storeToRefs(useUserStore())
const { t, locale } = useI18n()

const username = computed(() => user.value?.username)
const displayStatus = computed(() => username.value ? 'authorized' : 'anonym')
const currentLanguage = ref(localStorage.getItem('language') || 'en')

const allNavLinks = computed<NavLink[]>(() => [
  {
    name: 'global-feed',
    titleKey: 'navigation.home',
    display: 'all',
  },
  {
    name: 'login',
    titleKey: 'navigation.signIn',
    display: 'anonym',
  },
  {
    name: 'register',
    titleKey: 'navigation.signUp',
    display: 'anonym',
  },
  {
    name: 'create-article',
    titleKey: 'navigation.newPost',
    display: 'authorized',
    icon: 'ion-compose',
  },
  {
    name: 'settings',
    titleKey: 'navigation.settings',
    display: 'authorized',
    icon: 'ion-gear-a',
  },
  {
    name: 'profile',
    params: { username: username.value },
    titleKey: '',
    display: 'authorized',
  },
])

const navLinks = computed(() => allNavLinks.value.filter(
  l => l.display === displayStatus.value || l.display === 'all',
))

function changeLanguage(lang: string) {
  currentLanguage.value = lang
  locale.value = lang
  localStorage.setItem('language', lang)
}
</script>
