<template>
  <div v-if="error" class="container page">
    <div class="error-messages">
      <p>{{ error }}</p>
      <AppLink class="btn btn-outline-primary btn-sm" name="global-feed">
        ← Back to Home
      </AppLink>
    </div>
  </div>

  <div v-else-if="article">
    <div class="banner" data-testid="article-banner">
      <div class="container">
        <h1>{{ article.title }}</h1>

        <ArticleDetailMeta
          v-if="article"
          :article="article"
          @update="updateArticle"
        />
      </div>
    </div>

    <div class="container page">
      <div class="row article-content">
        <!-- eslint-disable vue/no-v-html -->
        <div
          id="article-content"
          class="col-md-12"
          data-testid="article-body"
          v-html="articleHandledBody"
        />
        <!-- eslint-enable vue/no-v-html -->

        <!-- TODO: abstract tag list component -->
        <ul class="tag-list">
          <li
            v-for="tag in article.tagList"
            :key="tag"
            class="tag-default tag-pill tag-outline"
            data-testid="article-tag"
          >
            {{ tag }}
          </li>
        </ul>
      </div>

      <hr>

      <div class="article-actions" data-testid="article-actions">
        <ArticleDetailMeta
          v-if="article"
          :article="article"
          @update="updateArticle"
        />
      </div>
    </div>
  </div>

  <div v-else class="container page">
    Article is loading...
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLink from 'src/components/AppLink.vue'
import marked from 'src/plugins/marked'
import { api, isFetchError } from 'src/services'
import type { Article } from 'src/services/api'
import ArticleDetailMeta from './ArticleDetailMeta.vue'

const route = useRoute()
const slug = route.params.slug as string

const article = ref<Article | null>(null)
const error = ref<string | null>(null)

const articleHandledBody = computed(() => article.value ? marked(article.value.body) : '')

function updateArticle(newArticle: Article) {
  if (article.value) {
    Object.assign(article.value, newArticle)
  }
}

onMounted(async () => {
  error.value = null
  try {
    const fetchedArticle = await api.articles.getArticle(slug).then(res => res.data.article)
    article.value = reactive(fetchedArticle)
  }
  catch (error_) {
    if (isFetchError(error_)) {
      if (error_.status === 404) {
        error.value = 'Article not found.'
      }
      else {
        error.value = 'Failed to load article. Please try again later.'
      }
    }
    else {
      error.value = 'An unexpected error occurred.'
    }
  }
})
</script>

<style scoped>
.error-messages {
  text-align: center;
  padding: 2rem;
}

.error-messages p {
  color: #b85c5c;
  font-size: 1.1rem;
  margin-bottom: 1.5rem;
}
</style>
