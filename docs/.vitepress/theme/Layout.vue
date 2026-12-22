<script setup lang="ts">
import { computed } from "vue";
import { useData, withBase } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import HomeMathPiece from "./components/HomeMathPiece.vue";
import HomeVPHomeFeatures from "./components/HomeVPHomeFeatures.vue";
import DocAsideScientistSketch from "./components/DocAsideScientistSketch.vue";
import GalleryAsideOutline from "./components/GalleryAsideOutline.vue";
import LearningModuleDocMeta from "./components/LearningModuleDocMeta.vue";
import LearningModulePager from "./components/LearningModulePager.vue";
import ModuleTopNav from "./components/ModuleTopNav.vue";
import NavMissionVerse from "./components/NavMissionVerse.vue";
import NotFoundPage from "./components/NotFoundPage.vue";

const { Layout: DefaultLayout } = DefaultTheme;
const { frontmatter } = useData();

const isHome = computed(() => frontmatter.value.layout === "home");

const heroText = computed(() => {
  const h = frontmatter.value.hero as { text?: string } | undefined;
  return h?.text;
});

const heroTagline = computed(() => {
  const h = frontmatter.value.hero as { tagline?: string } | undefined;
  return h?.tagline;
});

function hideBroken(e: Event) {
  const el = e.target as HTMLImageElement;
  el.style.display = "none";
}
</script>

<template>
  <DefaultLayout>
    <template #nav-bar-title-after>
      <NavMissionVerse />
    </template>

    <template v-if="isHome" #home-hero-info>
      <div class="hero-math-decor" aria-hidden="true">
        <HomeMathPiece name="sudoku" />
      </div>
      <div class="vp-hero-copy">
        <h1 class="heading vp-hero-with-mascot">
          <span v-if="heroText" class="text vp-hero-math-line" v-html="heroText"></span>
        </h1>
        <img
          class="vp-hero-flora vp-hero-rainbow"
          :src="withBase('/decorative/hero-sketch/rainbow.webp')"
          width="768"
          height="512"
          fetchpriority="high"
          decoding="async"
          alt=""
          aria-hidden="true"
          draggable="false"
          @error="hideBroken"
        />
        <p v-if="heroTagline" class="tagline vp-hero-tagline-comment">
          <span class="vp-hero-comment-pipe" aria-hidden="true">|</span>
          <span v-html="heroTagline"></span>
        </p>
        <p class="vp-hero-math-euler" aria-hidden="true">
          <span class="vp-hero-math-formula">e<sup>i&pi;</sup> + 1 = 0</span>
        </p>
      </div>
    </template>

    <template v-if="isHome" #home-features-before>
      <div class="home-features-custom">
        <HomeVPHomeFeatures />
      </div>
    </template>

    <template #doc-before>
      <ModuleTopNav />
    </template>

    <template #aside-top>
      <LearningModuleDocMeta />
    </template>

    <template #aside-outline-before>
      <GalleryAsideOutline />
    </template>

    <template #aside-outline-after>
      <DocAsideScientistSketch />
    </template>

    <template #doc-after>
      <LearningModulePager />
    </template>

    <template #not-found>
      <NotFoundPage />
    </template>
  </DefaultLayout>
</template>
