<template>
  <div class="editor-page">
    <div class="container page">
      <div class="row">
        <div class="col-md-10 offset-md-1 col-xs-12">
          <ul v-if="errors.length > 0" class="error-messages">
            <li v-for="(error, index) in errors" :key="index">
              {{ error }}
            </li>
          </ul>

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
                  Body needs at least {{ MIN_BODY_LENGTH }} characters, {{ bodyWordsRemaining }} remaining
                </template>
                <template v-else>
                  Body meets the {{ MIN_BODY_LENGTH }} characters requirement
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
                Save Draft
              </button>
              <button
                type="submit"
                class="btn btn-lg btn-primary"
                :disabled="isPublishDisabled || isSubmitting"
              >
                <span v-if="isSubmitting">Publishing...</span>
                <span v-else>Publish Article</span>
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
import { api, isFetchError } from 'src/services'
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
const { MIN_BODY_LENGTH, updateDraft, resetDraft, clearSavedDraft, restoreDraft, hasUnsavedChanges, getBodyWordsRemaining, isBodyLongEnough: checkBodyLongEnough } = draftStore

const isEditingPublishedArticle = computed(() => !!slug.value)

const form: FormState = reactive({
  title: '',
  description: '',
  body: '',
  tagList: [],
})

const errors = ref<string[]>([])
const isSubmitting = ref(false)
const isNavigatingAway = ref(false)

let initialPublishedArticle: DraftArticle | null = null
let navigationGuardRemoveFn: (() => void) | null = null

const newTag = ref<string>('')
function addTag() {
  form.tagList.push(newTag.value.trim())
  newTag.value = ''
}
function removeTag(tag: string) {
  form.tagList = form.tagList.filter(t => t !== tag)
}

const bodyWordsRemaining = computed(() => getBodyWordsRemaining(form.body))
const isBodyLongEnough = computed(() => checkBodyLongEnough(form.body))

watch(
  () => ({
    title: form.title,
    description: form.description,
    body: form.body,
    tagList: [...form.tagList],
  }),
  newValue => {
    if (!isEditingPublishedArticle.value && !isSubmitting.value && !isNavigatingAway.value) {
      updateDraft(newValue)
    }
  },
  { deep: true },
)

const hasDraftChanges = computed(() => {
  if (isSubmitting.value || isNavigatingAway.value) {
    return false
  }

  const currentForm: DraftArticle = {
    title: form.title,
    description: form.description,
    body: form.body,
    tagList: [...form.tagList],
  }

  if (isEditingPublishedArticle.value) {
    return hasUnsavedChanges(currentForm, initialPublishedArticle || undefined)
  }
  return hasUnsavedChanges(currentForm)
})

const isPublishDisabled = computed(() => {
  const hasBasicContent = !!(form.title && form.description && form.body)
  return !hasBasicContent || !isBodyLongEnough.value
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
  if (hasDraftChanges.value && !isSubmitting.value && !isNavigatingAway.value) {
    event.preventDefault()
    event.returnValue = 'You have unsaved changes. Are you sure you want to leave?'
    return 'You have unsaved changes. Are you sure you want to leave?'
  }
}

function onSaveDraft() {
  updateDraft({
    title: form.title,
    description: form.description,
    body: form.body,
    tagList: [...form.tagList],
  })
  errors.value = []
}

function resetAllStates() {
  form.title = ''
  form.description = ''
  form.body = ''
  form.tagList = []
  initialPublishedArticle = null
  clearSavedDraft()
  resetDraft()
}

function setupNavigationGuard() {
  navigationGuardRemoveFn = router.beforeEach((_to, from, next) => {
    if (from.name === 'create-article' || from.name === 'edit-article') {
      if (hasDraftChanges.value) {
        // eslint-disable-next-line no-alert -- Native confirmation for navigation guard
        const confirmed = globalThis.confirm('You have unsaved changes. Are you sure you want to leave?')
        if (confirmed) {
          isNavigatingAway.value = true
          resetAllStates()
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
}

onMounted(async () => {
  errors.value = []
  isNavigatingAway.value = false

  if (slug.value) {
    try {
      await fetchArticle(slug.value)
    }
    catch (error) {
      if (isFetchError(error)) {
        const errorData = error.error as { errors?: Record<string, string[]> }
        if (errorData.errors) {
          errors.value = Object.entries(errorData.errors).map(
            ([field, messages]) => `${field} ${messages?.[0] || ''}`,
          )
        }
        else {
          errors.value = ['Failed to load article. Please try again.']
        }
      }
      else {
        errors.value = ['An unexpected error occurred.']
      }
    }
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

  setupNavigationGuard()
  window.addEventListener('beforeunload', handleBeforeUnload)
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  if (navigationGuardRemoveFn) {
    navigationGuardRemoveFn()
  }
})

async function onSubmit() {
  errors.value = []
  isSubmitting.value = true

  try {
    let article: Article
    if (slug.value) {
      article = await api.articles.updateArticle(slug.value, { article: form }).then(res => res.data.article)
    }
    else {
      article = await api.articles.createArticle({ article: form }).then(res => res.data.article)
    }

    isNavigatingAway.value = true
    resetAllStates()
    isSubmitting.value = false

    return router.push({ name: 'article', params: { slug: article.slug } })
  }
  catch (error) {
    isSubmitting.value = false

    if (isFetchError(error)) {
      const errorData = error.error as { errors?: Record<string, string[]> }
      if (errorData.errors) {
        errors.value = Object.entries(errorData.errors).map(
          ([field, messages]) => `${field} ${messages?.[0] || ''}`,
        )
      }
      else {
        errors.value = ['Failed to publish article. Please try again.']
      }
    }
    else {
      errors.value = ['An unexpected error occurred.']
    }
  }
}
</script>

<style scoped>
.error-messages {
  color: #b85c5c;
  list-style: none;
  padding: 0;
  margin-bottom: 1rem;
}

.text-danger {
  color: #b85c5c;
}
.text-xs-right {
  text-align: right;
  margin-top: 0.5rem;
  font-size: 0.875rem;
}
</style>
