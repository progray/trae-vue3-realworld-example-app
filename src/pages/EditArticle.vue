<template>
  <div class="editor-page">
    <div class="container page">
      <div class="row">
        <div class="col-md-10 offset-md-1 col-xs-12">
          <form @submit.prevent="onSubmit">
            <fieldset class="form-group">
              <input
                type="text"
                class="form-control form-control-lg"
                aria-label="Title"
                v-model="form.title"
                placeholder="Article Title"
              >
            </fieldset>
            <fieldset class="form-group">
              <input
                type="text"
                class="form-control form-control-lg"
                aria-label="Description"
                v-model="form.description"
                placeholder="What's this article about?"
              >
            </fieldset>
            <fieldset class="form-group">
              <textarea
                class="form-control"
                aria-label="Body"
                v-model="form.body"
                placeholder="Write your article (in markdown)"
                :rows="8"
              />
              <p
                class="text-xs-right"
                :class="{ 'text-danger': !isBodyLongEnough }"
              >
                <template v-if="!isBodyLongEnough">
                  正文至少需要 {{ MIN_BODY_LENGTH }} 字，还差 {{ bodyWordsRemaining }} 字
                </template>
                <template v-else>
                  正文已满足 {{ MIN_BODY_LENGTH }} 字要求
                </template>
              </p>
            </fieldset>
            <fieldset class="form-group">
              <input
                type="text"
                class="form-control"
                aria-label="Tags"
                v-model="newTag"
                placeholder="Enter tags"
                @change="addTag"
                @keypress.enter.prevent="addTag"
              >
              <div class="tag-list">
                <span
                  v-for="tag in form.tagList"
                  :key="tag"
                  class="tag-default tag-pill"
                >
                  <i
                    class="ion-close-round"
                    role="button"
                    :aria-label="`Delete tag: ${tag}`"
                    tabindex="0"
                    @click="removeTag(tag)"
                    @keypress.enter="removeTag(tag)"
                  />
                  {{ tag }}
                </span>
              </div>
            </fieldset>
            <div class="pull-xs-right">
              <button
                type="button"
                class="btn btn-lg btn-secondary"
                style="margin-right: 10px;"
                :disabled="!hasDraftChanges"
                @click="onSaveDraft"
              >
                保存草稿
              </button>
              <button
                type="submit"
                class="btn btn-lg btn-primary"
                :disabled="isPublishDisabled"
              >
                Publish Article
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from 'src/services'
import type { Article } from 'src/services/api'
import { useDraftStore } from 'src/store/draft'
import type { DraftArticle } from 'src/store/draft'

interface FormState {
  title: string
  description: string
  body: string
  tagList: string[]
}

const route = useRoute()
const router = useRouter()
const slug = computed<string>(() => route.params.slug as string)

const draftStore = useDraftStore()
const {
  bodyWordsRemaining,
  isBodyLongEnough,
  MIN_BODY_LENGTH,
  hasDraft,
  updateDraft,
  resetDraft,
  clearSavedDraft,
  restoreDraft,
  hasUnsavedChanges,
} = draftStore

const isEditingPublishedArticle = computed(() => !!slug.value)

const form: FormState = reactive({
  title: '',
  description: '',
  body: '',
  tagList: [],
})

let initialPublishedArticle: DraftArticle | null = null

const newTag = ref<string>('')
function addTag() {
  form.tagList.push(newTag.value.trim())
  newTag.value = ''
}
function removeTag(tag: string) {
  form.tagList = form.tagList.filter(t => t !== tag)
}

watch(
  () => ({
    title: form.title,
    description: form.description,
    body: form.body,
    tagList: [...form.tagList],
  }),
  newValue => {
    if (!isEditingPublishedArticle.value) {
      updateDraft(newValue)
    }
  },
  { deep: true },
)

const hasDraftChanges = computed(() => {
  if (isEditingPublishedArticle.value) {
    return hasUnsavedChanges(initialPublishedArticle || undefined)
  }
  return hasDraft
})

const isPublishDisabled = computed(() => {
  const hasBasicContent = !!(form.title && form.description && form.body)
  return !hasBasicContent || !isBodyLongEnough
})

async function fetchArticle(slug: string) {
  const article = await api.articles.getArticle(slug).then(res => res.data.article)

  form.title = article.title
  form.description = article.description
  form.body = article.body
  form.tagList = article.tagList

  initialPublishedArticle = {
    title: article.title,
    description: article.description,
    body: article.body,
    tagList: article.tagList,
  }
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (hasDraftChanges.value) {
    event.preventDefault()
    event.returnValue = '您有未保存的更改，确定要离开吗？'
    return '您有未保存的更改，确定要离开吗？'
  }
}

function onSaveDraft() {
  if (isEditingPublishedArticle.value) {
    updateDraft({
      title: form.title,
      description: form.description,
      body: form.body,
      tagList: [...form.tagList],
    })
  }
  else {
    draftStore.saveDraft()
  }
}

onMounted(async () => {
  if (slug.value) {
    await fetchArticle(slug.value)
  }
  else {
    const savedDraft = restoreDraft()
    if (savedDraft) {
      form.title = savedDraft.title
      form.description = savedDraft.description
      form.body = savedDraft.body
      form.tagList = [...savedDraft.tagList]
    }
  }

  window.addEventListener('beforeunload', handleBeforeUnload)
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
})

async function onSubmit() {
  let article: Article
  if (slug.value) {
    article = await api.articles.updateArticle(slug.value, { article: form }).then(res => res.data.article)
  }
  else {
    article = await api.articles.createArticle({ article: form }).then(res => res.data.article)
    clearSavedDraft()
    resetDraft()
  }

  return router.push({ name: 'article', params: { slug: article.slug } })
}

const removeNavigationGuard = router.beforeEach((_to, from, next) => {
  if (from.name === 'create-article' || from.name === 'edit-article') {
    if (hasDraftChanges.value) {
      // eslint-disable-next-line no-alert -- 用户要求使用原生拦截提示
      const confirmed = globalThis.confirm('您有未保存的更改，确定要离开吗？')
      if (confirmed) {
        next()
      }
      else {
        next(false)
      }
    }
    else {
      next()
    }
  }
  else {
    next()
  }
})

onUnmounted(() => {
  removeNavigationGuard()
})
</script>

<style scoped>
.text-danger {
  color: #b85c5c;
}
.text-xs-right {
  text-align: right;
  margin-top: 0.5rem;
  font-size: 0.875rem;
}
</style>
