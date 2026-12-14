<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { withBase } from "vitepress";
import { useDocAsideScientist } from "../composables/useDocAsideScientist";

const { scientist } = useDocAsideScientist();

const targetSrc = computed(() =>
  scientist.value ? withBase(scientist.value.image) : null
);

/** SSR-initialized so the first load paints immediately without hydration flash;
 *  subsequent route swaps decode offscreen before fading in. */
const displaySrc = ref<string | null>(targetSrc.value);
const displayName = ref<string | null>(scientist.value?.name ?? null);
const fading = ref(false);
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
});

watch(
  targetSrc,
  (src, _prev, onCleanup) => {
    if (!src) {
      displaySrc.value = null;
      displayName.value = null;
      fading.value = false;
      return;
    }
    if (src === displaySrc.value) {
      displayName.value = scientist.value?.name ?? null;
      return;
    }
    if (!mounted.value || typeof Image === "undefined") {
      displaySrc.value = src;
      displayName.value = scientist.value?.name ?? null;
      return;
    }

    let cancelled = false;
    onCleanup(() => {
      cancelled = true;
    });

    const img = new Image();
    img.decoding = "async";
    img.onload = async () => {
      try {
        if (typeof img.decode === "function") await img.decode();
      } catch {
        /* still swap if load succeeded */
      }
      if (cancelled) return;
      fading.value = true;
      displaySrc.value = src;
      displayName.value = scientist.value?.name ?? null;
      requestAnimationFrame(() => {
        if (!cancelled) fading.value = false;
      });
    };
    img.onerror = () => {
      if (cancelled) return;
      displaySrc.value = src;
      displayName.value = scientist.value?.name ?? null;
      fading.value = false;
    };
    img.src = src;
  }
);

function hideBroken(e: Event) {
  const el = e.target as HTMLImageElement;
  el.style.display = "none";
}
</script>

<template>
  <figure
    v-if="displaySrc"
    class="site-sketch-decor site-sketch-decor--aside doc-aside-scientist"
    :class="{ 'is-swapping': fading }"
    aria-hidden="true"
  >
    <img
      class="site-sketch-decor__img"
      :src="displaySrc"
      :alt="displayName ?? ''"
      width="360"
      height="540"
      decoding="async"
      draggable="false"
      @error="hideBroken"
    />
  </figure>
</template>

<style scoped>
.doc-aside-scientist {
  width: min(100%, 8.25rem);
  aspect-ratio: 2 / 3;
  margin-top: 1.05rem;
  transition: opacity 160ms ease;
}

.doc-aside-scientist.is-swapping {
  opacity: 0.55;
}
</style>
