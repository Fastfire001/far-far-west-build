<script setup lang="ts">
// The tags the game shows next to a joker's card when it is hovered (max copies, diminishing returns, Luck…), as dark
// bands with their icon in the tag's colour. Spans only: it is also shown inside the catalog's card buttons.
import { computed } from 'vue'
import { jokerTagById, type Joker } from '@/domain/gameData'
import { iconUrl } from '@/icons'
import { useLanguageStore } from '@/stores/language'

const props = defineProps<{ joker: Joker }>()

const language = useLanguageStore()
const tags = computed(() => props.joker.tags.flatMap((id) => jokerTagById.get(id) ?? []))
</script>

<template>
  <span v-if="tags.length" class="joker-tags">
    <span v-for="tag in tags" :key="tag.id" class="tag">
      <!-- The icon is a white pictogram: drawn as a mask, in the tag's colour. -->
      <span class="tag-icon" :style="{ '--icon': `url(${iconUrl(tag.id)})`, background: tag.color }" aria-hidden="true" />
      <span class="tag-text">{{ language.gameTagText(tag.id) }}</span>
    </span>
  </span>
</template>

<style scoped>
.joker-tags {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  text-align: left;
}
.tag {
  align-items: flex-start;
  background: rgb(24 22 30 / 94%);
  border: 1px solid rgb(255 255 255 / 12%);
  box-shadow: 0 2px 6px rgb(0 0 0 / 45%);
  color: white;
  display: flex;
  font-family: var(--font-title);
  font-size: 0.95rem;
  gap: 0.4rem;
  line-height: 1.2;
  padding: 0.3rem 0.55rem;
  text-shadow: none;
}
.tag-icon {
  flex: none;
  height: 1.1rem;
  margin-top: 0.05rem;
  mask: var(--icon) center / contain no-repeat;
  width: 1.1rem;
}
.tag-text {
  white-space: pre-line;
}
</style>
