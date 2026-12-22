<script setup lang="ts">
import { withBase } from "vitepress";

const links = [
  { text: "Home", href: "/" },
  { text: "CV", href: "/cv" },
  { text: "Learning", href: "/learning/" },
  { text: "Demo", href: "/demos/" }
];
</script>

<template>
  <section class="site-404" aria-labelledby="site-404-title">
    <p class="site-404__code" aria-hidden="true">404</p>
    <h1 id="site-404-title" class="site-404__title">This page could not be found.</h1>
    <p class="site-404__lead">
      Like an unproved conjecture, it may not exist yet, or it may have moved. Try one of these instead:
    </p>
    <nav class="site-404__links" aria-label="Suggested pages">
      <a v-for="link in links" :key="link.href" :href="withBase(link.href)">{{ link.text }}</a>
    </nav>
  </section>
</template>

<style scoped>
.site-404 {
  max-width: 34rem;
  margin: 0 auto;
  padding: 4.5rem var(--site-gutter) 5rem;
}

.site-404__code {
  margin: 0 0 0.35rem;
  font-family: var(--site-display-font);
  font-size: clamp(3.4rem, 9vw, 5.2rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--site-border-strong);
}

.site-404__title {
  margin: 0;
  font-family: var(--site-display-font);
  font-size: var(--site-h1-size);
  font-weight: var(--site-h1-weight);
  line-height: var(--site-h1-line-height);
  letter-spacing: -0.024em;
  color: var(--site-text);
}

.site-404__lead {
  margin: 0.9rem 0 1.4rem;
  font-style: italic;
  color: var(--site-text-muted);
}

.site-404__links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.1rem;
}

.site-404__links a {
  padding-bottom: 0.1rem;
  border-bottom: 1px solid transparent;
  font-family: var(--site-sans);
  font-size: var(--fs-md);
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--site-accent);
  text-decoration: none;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.site-404__links a:hover {
  color: var(--site-accent-hover);
  border-bottom-color: var(--site-accent);
}
</style>
