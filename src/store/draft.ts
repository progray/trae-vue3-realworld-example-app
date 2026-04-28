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

  function hasUnsavedChanges(current: DraftArticle, compareTo?: DraftArticle): boolean {
    if (!compareTo) {
      return !!(
        current.title.trim()
        || current.description.trim()
        || current.body.trim()
        || current.tagList.length > 0
      )
    }

    return (
      current.title !== compareTo.title
      || current.description !== compareTo.description
      || current.body !== compareTo.body
      || JSON.stringify(current.tagList) !== JSON.stringify(compareTo.tagList)
    )
  }

  function getBodyWordsRemaining(body: string): number {
    const remaining = MIN_BODY_LENGTH - body.length
    return Math.max(0, remaining)
  }

  function isBodyLongEnough(body: string): boolean {
    return body.length >= MIN_BODY_LENGTH
  }

  watch(draft, () => {
    saveDraft()
  }, { deep: true })

  return {
    draft,
    hasDraft,
    MIN_BODY_LENGTH,
    updateDraft,
    resetDraft,
    saveDraft,
    clearSavedDraft,
    restoreDraft,
    getDraft,
    hasUnsavedChanges,
    getBodyWordsRemaining,
    isBodyLongEnough,
  }
})
