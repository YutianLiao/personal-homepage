<template>
  <!-- GPU-friendly layered radial-gradient nebula (replaces 14x full-screen blur(58px) layers). -->
  <div class="km-nebula" aria-hidden="true">
    <div class="km-nebula__base" />
    <div class="km-nebula__aurora km-nebula__aurora--a" />
    <div class="km-nebula__aurora km-nebula__aurora--b" />
    <div class="km-nebula__vignette" />
  </div>
</template>

<style scoped>
.km-nebula {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: #03060e;
  contain: strict;
}

.km-nebula__base {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 68% 55% at 14% 12%, rgba(45, 145, 225, 0.28) 0%, transparent 66%),
    radial-gradient(ellipse 62% 52% at 86% 24%, rgba(105, 68, 205, 0.26) 0%, transparent 64%),
    radial-gradient(ellipse 56% 48% at 22% 84%, rgba(235, 128, 68, 0.18) 0%, transparent 60%),
    radial-gradient(ellipse 60% 48% at 78% 82%, rgba(45, 165, 190, 0.2) 0%, transparent 62%),
    linear-gradient(155deg, #090616 0%, #050c19 35%, #071323 65%, #040914 100%);
}

.km-nebula__aurora {
  position: absolute;
  inset: -8%;
  pointer-events: none;
  opacity: 0.72;
}

.km-nebula__aurora--a {
  background:
    radial-gradient(ellipse 46% 38% at 32% 28%, rgba(70, 175, 245, 0.18) 0%, transparent 68%),
    radial-gradient(ellipse 42% 36% at 74% 68%, rgba(140, 88, 225, 0.16) 0%, transparent 66%);
  animation: km-aurora-drift-a 36s ease-in-out infinite alternate;
}

.km-nebula__aurora--b {
  background:
    radial-gradient(ellipse 40% 34% at 68% 22%, rgba(64, 210, 175, 0.14) 0%, transparent 66%),
    radial-gradient(ellipse 44% 34% at 20% 72%, rgba(255, 148, 86, 0.12) 0%, transparent 64%);
  animation: km-aurora-drift-b 44s ease-in-out infinite alternate;
}

.km-nebula__vignette {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 58% 50% at 50% 50%, rgba(3, 6, 14, 0.56) 0%, transparent 100%),
    radial-gradient(ellipse 96% 92% at 50% 48%, transparent 38%, rgba(2, 5, 12, 0.55) 100%);
  pointer-events: none;
}

@keyframes km-aurora-drift-a {
  from { transform: translate3d(-1.5%, -1%, 0) scale(1); }
  to { transform: translate3d(1.8%, 1.2%, 0) scale(1.03); }
}

@keyframes km-aurora-drift-b {
  from { transform: translate3d(1.5%, 1%, 0) scale(1); }
  to { transform: translate3d(-1.6%, -1.4%, 0) scale(1.03); }
}

@media (prefers-reduced-motion: reduce) {
  .km-nebula__aurora--a,
  .km-nebula__aurora--b {
    animation: none;
  }
}
</style>
