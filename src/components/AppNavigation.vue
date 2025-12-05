<template>
  <nav class="navbar navbar-light">
    <div class="container">
      <AppLink
        class="navbar-brand"
        name="global-feed"
      >
        conduit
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
            style="background: transparent; border: none; cursor: pointer;"
            v-model="currentLocale"
            @change="switchLocale"
          >
            <option value="en">English</option>
            <option value="zh-CN">中文</option>
          </select>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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

const username = computed(() => user.value?.username)
const displayStatus = computed(() => username.value ? 'authorized' : 'anonym')
const currentLocale = ref(locale.value)

// 监听语言变化并保存到LocalStorage
watch(locale, newLocale => {
  currentLocale.value = newLocale
  localStorage.setItem('locale', newLocale)
})

// 切换语言
function switchLocale() {
  locale.value = currentLocale.value
}

const allNavLinks = computed<NavLink[]>(() => [
  {
    name: 'global-feed',
    title: t('header.home'),
    display: 'all',
  },
  {
    name: 'login',
    title: t('header.login'),
    display: 'anonym',
  },
  {
    name: 'register',
    title: t('header.register'),
    display: 'anonym',
  },
  {
    name: 'create-article',
    title: 'New Post',
    display: 'authorized',
    icon: 'ion-compose',
  },
  {
    name: 'settings',
    title: t('header.settings'),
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
