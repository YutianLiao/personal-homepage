<script setup lang="ts">
import { withBase } from "vitepress";

function hideBroken(e: Event) {
  const el = e.target as HTMLImageElement;
  el.style.display = "none";
}
</script>

<template>
  <!-- Rendered directly in VitePress #nav-bar-title-after (SSR-safe, zero Teleport flash).
       Marked aria-hidden so the home link keeps a concise accessible name ("Yutian Liao"). -->
  <span class="nav-mission-verse" aria-hidden="true">
    <img
      class="nav-mission-verse__scholar"
      :src="withBase('/decorative/navigation/scholar-back.webp')"
      width="24"
      height="34"
      alt=""
      decoding="async"
      draggable="false"
      @error="hideBroken"
    />
    <span class="nav-mission-verse__quote">
      <span class="nav-mission-verse__line">
        <span>为天地立心</span>
        <span>为生民立命</span>
      </span>
      <span class="nav-mission-verse__line">
        <span>为往圣继绝学</span>
        <span>为万世开太平</span>
      </span>
    </span>
  </span>
</template>
