<template>
  <div class="async-placeholder" role="status" aria-live="polite" aria-label="Loading module">
    <div class="async-placeholder__bar" />
    <p class="async-placeholder__label">Loading interactive module…</p>
  </div>
</template>

<style scoped>
.async-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  min-height: 18rem;
  padding: 2rem;
  color: var(--site-text-muted);
  font-family: var(--site-sans);
  font-size: var(--fs-sm);
}

.async-placeholder__bar {
  width: 6rem;
  height: 2px;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    transparent,
    var(--site-accent),
    transparent
  );
  animation: async-pulse 1.2s ease-in-out infinite;
}

.async-placeholder__label {
  margin: 0;
  letter-spacing: 0.04em;
}

@keyframes async-pulse {
  0%, 100% {
    opacity: 0.35;
    transform: scaleX(0.75);
  }
  50% {
    opacity: 1;
    transform: scaleX(1.1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .async-placeholder__bar {
    animation: none;
    opacity: 0.7;
  }
}
</style>
