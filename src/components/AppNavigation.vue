<template>
  <nav class="navbar navbar-light">
    <div class="container">
      <AppLink
        class="navbar-brand"
        name="global-feed"
      >
        {{ t('appName') }}
      </AppLink>

      <ul class="nav navbar-nav pull-xs-right">
        <li
          v-for="link in navLinks"
          :key="link.name"
          class="nav-item"
        >
          <AppLink
            class="nav-link"
            :aria-label="link.title"
            :name="link.name"
            active-class="active"
            :params="link.params"
          >
            <i
              v-if="link.icon"
              :class="link.icon"
            />
            {{ link.title }}
          </AppLink>
        </li>
        <li class="nav-item">
          <select
            class="form-control"
            style="margin-top: 8px; width: auto;"
            v-model="currentLocale"
            @change="onLocaleChange"
          >
            <option value="en">English</option>
            <option value="zh-CN">简体中文</option>
          </select>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RouteParams } from 'vue-router'
import { storeToRefs } from 'pinia'
import type { AppRouteNames } from 'src/router'
import { useUserStore } from 'src/store/user'

interface NavLink {
  name: AppRouteNames
  params?: Partial<RouteParams>
  title: string
  icon?: string
  display: 'all' | 'anonym' | 'authorized'
}

const { user } = storeToRefs(useUserStore())
const { locale, t } = useI18n()

const currentLocale = ref(locale.value)

onMounted(() => {
  const savedLocale = localStorage.getItem('locale')
  if (savedLocale) {
    currentLocale.value = savedLocale
    locale.value = savedLocale
  }
})

function onLocaleChange() {
  locale.value = currentLocale.value
  localStorage.setItem('locale', currentLocale.value)
  globalThis.location.reload()
}

const username = computed(() => user.value?.username)
const displayStatus = computed(() => username.value ? 'authorized' : 'anonym')

const allNavLinks = computed<NavLink[]>(() => [
  {
    name: 'global-feed',
    title: t('navLinks.home'),
    display: 'all',
  },
  {
    name: 'login',
    title: t('navLinks.signIn'),
    display: 'anonym',
  },
  {
    name: 'register',
    title: t('navLinks.signUp'),
    display: 'anonym',
  },
  {
    name: 'create-article',
    title: t('navLinks.newPost'),
    display: 'authorized',
    icon: 'ion-compose',
  },
  {
    name: 'settings',
    title: t('navLinks.settings'),
    display: 'authorized',
    icon: 'ion-gear-a',
  },
  {
    name: 'profile',
    params: { username: username.value },
    title: username.value || '',
    display: 'authorized',
  },
])

const navLinks = computed(() => allNavLinks.value.filter(
  l => l.display === displayStatus.value || l.display === 'all',
))
</script>
