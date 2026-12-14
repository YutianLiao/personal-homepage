<script setup lang="ts">
import { computed } from "vue";
import { withBase } from "vitepress";
import { isExternalHttpUrl } from "../utils/route";

const props = defineProps<{
  title: string;
  details?: string;
  link?: string;
  rel?: string;
  target?: string;
}>();

const resolvedHref = computed(() => {
  if (!props.link) return undefined;
  return isExternalHttpUrl(props.link) ? props.link : withBase(props.link);
});

const resolvedTarget = computed(() => {
  if (props.target) return props.target;
  if (props.link && isExternalHttpUrl(props.link)) return "_blank";
  return undefined;
});

const resolvedRel = computed(() => {
  if (props.rel) return props.rel;
  if (resolvedTarget.value === "_blank") return "noopener noreferrer";
  return undefined;
});
</script>

<template>
  <component
    :is="resolvedHref ? 'a' : 'div'"
    class="VPFeature"
    :href="resolvedHref"
    :target="resolvedTarget"
    :rel="resolvedRel"
  >
    <article class="box">
      <h2 class="title" v-html="title" />
      <p v-if="details" class="details" v-html="details" />
    </article>
  </component>
</template>
