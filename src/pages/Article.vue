<template>
  <div class="article-page">
    <ArticleDetail />

    <div class="row">
      <div class="col-xs-12 col-md-8 offset-md-2">
        <ArticleDetailComments />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ArticleDetail from 'src/components/ArticleDetail.vue'
import ArticleDetailComments from 'src/components/ArticleDetailComments.vue'
</script>

<style scoped>
.row{
  margin-right: 0;
}
</style>
