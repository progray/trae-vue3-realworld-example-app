<template>
  <div v-if="error" class="container page">
    <p class="text-danger">{{ error }}</p>
  </div>

  <div v-else>
    <ArticleDetailCommentsForm
      :article-slug="slug"
      @add-comment="addComment"
    />

    <ArticleDetailComment
      v-for="comment in comments"
      :key="comment.id"
      :comment="comment"
      :username="username"
      @remove-comment="() => removeComment(comment.id)"
    />

    <div v-if="isLoading" class="container page">
      Comments are loading...
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { api, isFetchError } from 'src/services'
import type { Comment } from 'src/services/api'
import { useUserStore } from 'src/store/user'
import ArticleDetailComment from './ArticleDetailComment.vue'
import ArticleDetailCommentsForm from './ArticleDetailCommentsForm.vue'

const route = useRoute()
const slug = route.params.slug as string

const { user } = storeToRefs(useUserStore())

const username = computed(() => user.value?.username)

const comments = ref<Comment[]>([])
const error = ref<string | null>(null)
const isLoading = ref(true)

async function addComment(comment: Comment) {
  comments.value.unshift(comment)
}

async function removeComment(commentId: number) {
  try {
    await api.articles.deleteArticleComment(slug, commentId)
    comments.value = comments.value.filter(c => c.id !== commentId)
  }
  catch (error_) {
    console.error('Failed to delete comment:', error_)
  }
}

onMounted(async () => {
  error.value = null
  isLoading.value = true
  try {
    const fetchedComments = await api.articles.getArticleComments(slug).then(res => res.data.comments)
    comments.value = fetchedComments
  }
  catch (error_) {
    if (isFetchError(error_)) {
      error.value = 'Failed to load comments.'
    }
    else {
      error.value = 'An unexpected error occurred.'
    }
  }
  finally {
    isLoading.value = false
  }
})
</script>

<style scoped>
.text-danger {
  color: #b85c5c;
}
</style>
