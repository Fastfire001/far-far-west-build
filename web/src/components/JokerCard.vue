<script setup lang="ts">
// A joker as a card in the game's format, in the colour of its rarity: slot cost as dots, copies equipped, name, icon
// (also faded in two corners, as in the game), description, max copies and the level that unlocks a Unique joker. A button in the jokers catalog, a plain block in the slots' hover preview.
// In the catalog, hovering the card with the mouse (or focusing it with the keyboard) shows its tags over it, shifted
// to the right as in the game (to the left when there is no room).
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Joker } from '@/domain/gameData'
import { uniqueUnlockLevel } from '@/domain/progression'
import { iconUrl } from '@/icons'
import { useLanguageStore } from '@/stores/language'
import { RARITY_COLORS } from '@/ui/colors'
import JokerTags from '@/components/JokerTags.vue'

const props = withDefaults(
  defineProps<{
    joker: Joker
    /** Copies equipped on the carrier (0: not equipped). */
    copies?: number
    /** Why the joker cannot be added (red frame), empty if it can. */
    reason?: string
    tag?: 'button' | 'div'
  }>(),
  { copies: 0, reason: '', tag: 'div' },
)

const { t } = useI18n()
const language = useLanguageStore()

const tagsElement = ref<HTMLElement | null>(null)
const tagsPosition = ref<{ left: number; top: number } | null>(null)
const GAP = 12

async function showTags(target: EventTarget | null) {
  if (props.tag !== 'button' || !props.joker.tags.length || !(target instanceof HTMLElement)) return
  const card = target.getBoundingClientRect()
  tagsPosition.value = { left: -9999, top: 0 }
  // The position is computed once: scrolling would leave the tags behind.
  addEventListener('scroll', hideTags, { capture: true, passive: true })
  await nextTick()
  const tags = tagsElement.value
  if (!tags || !tagsPosition.value) return
  const { offsetWidth: w, offsetHeight: h } = tags
  const right = card.left + card.width * 0.55
  const left = right + w <= innerWidth - GAP ? right : card.left + card.width * 0.45 - w
  const top = Math.min(card.top + card.height * 0.45, innerHeight - GAP - h)
  tagsPosition.value = { left: Math.max(left, GAP), top: Math.max(top, GAP) }
}
function onPointerEnter(event: PointerEvent) {
  // Touch: a tap adds the joker, the tags would stay stuck on the card.
  if (event.pointerType === 'mouse') showTags(event.currentTarget)
}
function onFocus(event: FocusEvent) {
  if (event.currentTarget instanceof HTMLElement && event.currentTarget.matches(':focus-visible')) {
    showTags(event.currentTarget)
  }
}
function hideTags() {
  tagsPosition.value = null
  removeEventListener('scroll', hideTags, { capture: true })
}
onBeforeUnmount(hideTags)
</script>

<template>
  <component
    :is="tag"
    :type="tag === 'button' ? 'button' : undefined"
    class="card"
    :class="{ equipped: copies > 0, blocked: reason, interactive: tag === 'button' }"
    :style="{ '--rarity': RARITY_COLORS[joker.rarity] }"
    :aria-disabled="tag === 'button' ? Boolean(reason) : undefined"
    @pointerenter="onPointerEnter"
    @pointerleave="hideTags"
    @focus="onFocus"
    @blur="hideTags"
  >
    <span class="cost" :aria-label="t('jokers.cost', joker.slot_cost)">
      <span v-for="n in joker.slot_cost" :key="n" class="cost-dot" />
    </span>
    <span class="top">
      <img :src="iconUrl(joker.id)" alt="" class="corner-icon" />
      <span v-if="copies" class="copies">×{{ copies }}</span>
    </span>
    <span class="name">{{ language.gameName(joker.id) }}</span>
    <img :src="iconUrl(joker.id)" alt="" class="icon" />
    <span class="description">{{ language.gameDescription(joker.id) }}</span>
    <span class="footer">
      <span>{{ t('game.max_amount', { amount: joker.max_equip }) }}</span>
      <span v-if="uniqueUnlockLevel(joker)" class="unlock">
        🔓 {{ t('game.level_short', { lvl: uniqueUnlockLevel(joker) }) }}
      </span>
      <img :src="iconUrl(joker.id)" alt="" class="corner-icon" />
    </span>
    <span v-if="reason" class="reason">{{ reason }}</span>
    <Teleport v-if="tagsPosition" to="body">
      <div
        ref="tagsElement"
        class="card-tags"
        :style="{ left: `${tagsPosition.left}px`, top: `${tagsPosition.top}px` }"
        aria-hidden="true"
      >
        <JokerTags :joker="joker" />
      </div>
    </Teleport>
  </component>
</template>

<style scoped>
.card {
  align-items: center;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--rarity) 90%, white),
    color-mix(in srgb, var(--rarity) 80%, black)
  );
  border: 3px solid color-mix(in srgb, var(--rarity) 55%, white);
  border-radius: 10px;
  box-shadow: inset 0 0 0 2px rgb(0 0 0 / 20%);
  color: white;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  height: 100%;
  padding: 0.6rem 0.75rem 0.7rem;
  position: relative;
  text-align: center;
  text-shadow: 0 1px 2px rgb(0 0 0 / 35%);
  width: 100%;
}
.card.interactive {
  cursor: pointer;
  opacity: 0.6;
}
.card.interactive:hover,
.card.equipped {
  opacity: 1;
}
.card.equipped {
  box-shadow:
    inset 0 0 0 2px rgb(0 0 0 / 20%),
    0 0 16px color-mix(in srgb, var(--rarity) 70%, transparent);
}
.card.blocked {
  border-color: var(--danger);
  cursor: not-allowed;
}
.card.blocked:hover {
  opacity: 0.6;
}
.card.equipped.blocked:hover {
  opacity: 1;
}
.cost {
  display: flex;
  gap: 4px;
  justify-content: center;
}
.cost-dot {
  background: white;
  border-radius: 50%;
  height: 0.6rem;
  width: 0.6rem;
}
.top {
  align-items: center;
  display: flex;
  justify-content: space-between;
  min-height: 1.6rem;
  width: 100%;
}
.corner-icon {
  height: 1.6rem;
  opacity: 0.3;
  width: 1.6rem;
}
.copies {
  font-family: var(--font-title);
  font-size: 1.4rem;
  font-weight: 700;
}
.name {
  font-family: var(--font-title);
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.1;
}
.icon {
  filter: drop-shadow(0 1px 2px rgb(0 0 0 / 35%));
  height: 3.6rem;
  width: 3.6rem;
}
.description {
  flex: 1;
  font-size: 0.9rem;
  line-height: 1.3;
}
.footer {
  align-items: center;
  display: flex;
  font-family: var(--font-title);
  justify-content: space-between;
  width: 100%;
}
.card-tags {
  max-width: 17rem;
  pointer-events: none;
  position: fixed;
  width: max-content;
  z-index: 10;
}
.reason {
  background: var(--danger);
  border-radius: 3px;
  color: white;
  font-size: 0.8rem;
  padding: 0.1rem 0.4rem;
}
</style>
