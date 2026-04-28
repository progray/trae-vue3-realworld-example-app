import { computed, reactive, watch } from 'vue'
import { defineStore } from 'pinia'
import Storage from 'src/utils/storage'

export interface DraftArticle {
  title: string
  description: string
  body: string
  tagList: string[]
}

const MIN_BODY_LENGTH = 200

const draftStorage = new Storage<DraftArticle>('article-draft')

const defaultDraft: DraftArticle = {
  title: '',
  description: '',
  body: '',
  tagList: [],
}

export const useDraftStore = defineStore('draft', () => {
  const draft = reactive<DraftArticle>(draftStorage.get() || { ...defaultDraft })

  const hasDraft = computed(() => {
    return !!(
      draft.title.trim()
      || draft.description.trim()
      || draft.body.trim()
      || draft.tagList.length > 0
    )
  })

  const bodyWordCount = computed(() => draft.body.length)

  const bodyWordsRemaining = computed(() => {
    const remaining = MIN_BODY_LENGTH - draft.body.length
    return Math.max(0, remaining)
  })

  const isBodyLongEnough = computed(() => draft.body.length >= MIN_BODY_LENGTH)

  function updateDraft(updates: Partial<DraftArticle>) {
    Object.assign(draft, updates)
  }

  function resetDraft() {
    Object.assign(draft, defaultDraft)
  }

  function saveDraft() {
    draftStorage.set({ ...draft })
  }

  function clearSavedDraft() {
    draftStorage.remove()
  }

  function restoreDraft(): DraftArticle | null {
    const savedDraft = draftStorage.get()
    if (savedDraft) {
      Object.assign(draft, savedDraft)
      return { ...savedDraft }
    }
    return null
  }

  function getDraft(): DraftArticle {
    return { ...draft }
  }

  function hasUnsavedChanges(compareTo?: DraftArticle): boolean {
    if (!compareTo)
      return hasDraft.value

    return (
      draft.title !== compareTo.title
      || draft.description !== compareTo.description
      || draft.body !== compareTo.body
      || JSON.stringify(draft.tagList) !== JSON.stringify(compareTo.tagList)
    )
  }

  watch(draft, () => {
    saveDraft()
  }, { deep: true })

  return {
    draft,
    hasDraft,
    bodyWordCount,
    bodyWordsRemaining,
    isBodyLongEnough,
    updateDraft,
    resetDraft,
    saveDraft,
    clearSavedDraft,
    restoreDraft,
    getDraft,
    hasUnsavedChanges,
    MIN_BODY_LENGTH,
  }
})
