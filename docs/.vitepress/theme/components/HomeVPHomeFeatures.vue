<script setup lang="ts">
import { computed } from "vue";
import { useData } from "vitepress";
import HomeFeatureItem from "./HomeFeatureItem.vue";
import HomeBiographyFeature from "./HomeBiographyFeature.vue";
import HomeMathPiece from "./HomeMathPiece.vue";

interface HomeSectionItem {
  title: string;
  details?: string;
  link?: string;
  rel?: string;
  target?: string;
}

const { frontmatter } = useData();

const sections = computed<HomeSectionItem[]>(() => {
  const custom = frontmatter.value.homeSections as HomeSectionItem[] | undefined;
  const legacy = frontmatter.value.features as HomeSectionItem[] | undefined;
  return custom ?? legacy ?? [];
});

const bio = computed(() => sections.value.find((f) => f.title === "Biography") ?? null);
const others = computed(() => sections.value.filter((f) => f.title !== "Biography"));
const count = computed(() => others.value.length + (bio.value ? 1 : 0));
</script>

<template>
  <div v-if="count > 0" class="VPFeatures VPHomeFeatures">
    <div class="container">
      <div class="items">
        <div v-if="bio" class="item item--bio">
          <HomeBiographyFeature :details="bio.details ?? ''" />
          <HomeMathPiece name="geometry" />
        </div>
        <div
          v-for="feature in others"
          :key="feature.title"
          class="item"
        >
          <HomeFeatureItem
            :title="feature.title"
            :details="feature.details"
            :link="feature.link"
            :rel="feature.rel"
            :target="feature.target"
          />
        </div>
      </div>
    </div>
  </div>
</template>
