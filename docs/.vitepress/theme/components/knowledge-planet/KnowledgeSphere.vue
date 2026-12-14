<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import * as THREE from "three";
import type { FlatKnowledgePoint } from "./types";
import { createScene } from "./sphere/createScene";
import { createOrbits } from "./sphere/createOrbits";
import { createNodes, updateNodeHighlight } from "./sphere/createNodes";
import { createEdges, updateEdgeHighlight } from "./sphere/createEdges";
import { createRenderScheduler } from "./sphere/createRenderScheduler";

const props = defineProps<{
  points: FlatKnowledgePoint[];
  highlightIds: Set<string>;
  hasQuery: boolean;
  selectedId: string | null;
}>();

const emit = defineEmits<{
  select: [point: FlatKnowledgePoint | null];
}>();

const canvasRef = ref<HTMLElement | null>(null);
const hoveredId = ref<string | null>(null);
const webglError = ref("");

let ctx: ReturnType<typeof createScene> | null = null;
let scheduler: ReturnType<typeof createRenderScheduler> | null = null;
let orbitGroup: ReturnType<typeof createOrbits> | null = null;
let nodeGroup: ReturnType<typeof createNodes> | null = null;
let edgeGroup: ReturnType<typeof createEdges> | null = null;
let resizeObserver: ResizeObserver | null = null;
let cachedSubtopicMap = new Map<string, Set<string>>();
let focusRafId = 0;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pickTargets: THREE.Object3D[] = [];

function requestRender() {
  scheduler?.requestRender();
}

function buildSubtopicMap(points: FlatKnowledgePoint[]) {
  const map = new Map<string, Set<string>>();
  for (const p of points) {
    const set = map.get(p.l2Id) ?? new Set<string>();
    set.add(p.id);
    map.set(p.l2Id, set);
  }
  return map;
}

function rebuildScene() {
  if (!ctx) return;
  orbitGroup?.dispose();
  nodeGroup?.dispose();
  edgeGroup?.dispose();
  if (orbitGroup) ctx.scene.remove(orbitGroup.group);
  if (nodeGroup) ctx.scene.remove(nodeGroup.group);
  if (edgeGroup) ctx.scene.remove(edgeGroup.group);

  cachedSubtopicMap = buildSubtopicMap(props.points);
  orbitGroup = createOrbits();
  nodeGroup = createNodes(props.points);
  edgeGroup = createEdges(props.points);
  ctx.scene.add(orbitGroup.group);
  ctx.scene.add(edgeGroup.group);
  ctx.scene.add(nodeGroup.group);
  pickTargets.length = 0;
  pickTargets.push(...nodeGroup.meshes.values());
  applyNodeHighlight();
  applyEdgeHighlight();
  requestRender();
}

function applyNodeHighlight() {
  if (!nodeGroup) return;
  updateNodeHighlight(
    nodeGroup.meshes,
    props.highlightIds,
    props.hasQuery,
    props.selectedId,
    hoveredId.value
  );
  requestRender();
}

function applyEdgeHighlight() {
  if (!edgeGroup) return;
  updateEdgeHighlight(
    edgeGroup.group,
    props.highlightIds,
    cachedSubtopicMap,
    props.hasQuery,
    props.selectedId
  );
  requestRender();
}

/** Smoothly orbit the camera around the origin to face the selected point. */
function focusCameraOnPoint(pointId: string | null) {
  if (!ctx || !pointId) return;
  const targetPoint = props.points.find((p) => p.id === pointId);
  if (!targetPoint) return;

  if (focusRafId) {
    cancelAnimationFrame(focusRafId);
    focusRafId = 0;
  }

  const radius = ctx.camera.position.length() || 4.8;
  const startDir = ctx.camera.position.clone().normalize();
  const endDir = new THREE.Vector3(
    targetPoint.position.x,
    targetPoint.position.y,
    targetPoint.position.z
  ).normalize();

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || startDir.distanceTo(endDir) < 0.02) {
    ctx.camera.position.copy(endDir.multiplyScalar(radius));
    ctx.camera.lookAt(0, 0, 0);
    ctx.controls.update();
    requestRender();
    return;
  }

  const startTime = performance.now();
  const duration = 520;
  const qStart = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), startDir);
  const qEnd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), endDir);
  const qCur = new THREE.Quaternion();
  const vec = new THREE.Vector3();

  const step = (now: number) => {
    if (!ctx) return;
    const rawT = Math.min(1, (now - startTime) / duration);
    // Cubic ease-out
    const t = 1 - Math.pow(1 - rawT, 3);
    qCur.copy(qStart).slerp(qEnd, t);
    vec.set(0, 0, 1).applyQuaternion(qCur).multiplyScalar(radius);
    ctx.camera.position.copy(vec);
    ctx.camera.lookAt(0, 0, 0);
    ctx.controls.update();
    requestRender();
    if (rawT < 1) {
      focusRafId = requestAnimationFrame(step);
    } else {
      focusRafId = 0;
    }
  };
  focusRafId = requestAnimationFrame(step);
}

function cancelFocusAnimation() {
  if (focusRafId) {
    cancelAnimationFrame(focusRafId);
    focusRafId = 0;
  }
}

function pickPoint(clientX: number, clientY: number): FlatKnowledgePoint | null {
  if (!ctx || !nodeGroup || !canvasRef.value) return null;
  const rect = canvasRef.value.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, ctx.camera);
  const hits = raycaster.intersectObjects(pickTargets, false);
  if (!hits.length) return null;
  const id = hits[0].object.userData.pointId as string;
  return props.points.find((p) => p.id === id) ?? null;
}

let lastPointerMove = 0;

function onPointerMove(e: PointerEvent) {
  if (!ctx) return;
  const now = performance.now();
  if (now - lastPointerMove < 32) return;
  lastPointerMove = now;

  const hit = pickPoint(e.clientX, e.clientY);
  const next = hit?.id ?? null;
  if (next !== hoveredId.value) {
    hoveredId.value = next;
    applyNodeHighlight();
  }
  ctx.renderer.domElement.style.cursor = hit ? "pointer" : "grab";
}

let pointerDownX = 0;
let pointerDownY = 0;

function onPointerDown(e: PointerEvent) {
  cancelFocusAnimation();
  pointerDownX = e.clientX;
  pointerDownY = e.clientY;
}

function onPointerUp(e: PointerEvent) {
  const dx = e.clientX - pointerDownX;
  const dy = e.clientY - pointerDownY;
  if (dx * dx + dy * dy > 36) return;

  const hit = pickPoint(e.clientX, e.clientY);
  if (hit && hit.id === props.selectedId) {
    emit("select", null);
  } else {
    emit("select", hit);
  }
}

function onContextLost(e: Event) {
  e.preventDefault();
  webglError.value = "WebGL 渲染上下文已断开，刷新页面即可恢复 3D 星球。";
}

watch(() => props.points, () => rebuildScene(), { deep: true });

watch(
  () => [props.hasQuery, props.selectedId, [...props.highlightIds].sort().join(",")] as const,
  () => {
    applyNodeHighlight();
    applyEdgeHighlight();
  }
);

watch(
  () => props.selectedId,
  (nextId) => {
    if (nextId) focusCameraOnPoint(nextId);
  }
);

onMounted(() => {
  if (!canvasRef.value) return;
  try {
    ctx = createScene(canvasRef.value);
    scheduler = createRenderScheduler(ctx);
    rebuildScene();

    const el = ctx.renderer.domElement;
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("webglcontextlost", onContextLost);

    resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        ctx?.resize(width, height);
        requestRender();
      }
    });
    resizeObserver.observe(canvasRef.value);
  } catch {
    webglError.value = "当前浏览器环境不支持 WebGL，可通过左右栏浏览和搜索所有知识点。";
  }
});

onUnmounted(() => {
  cancelFocusAnimation();
  scheduler?.dispose();
  scheduler = null;
  resizeObserver?.disconnect();
  if (ctx) {
    const el = ctx.renderer.domElement;
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("webglcontextlost", onContextLost);
  }
  orbitGroup?.dispose();
  nodeGroup?.dispose();
  edgeGroup?.dispose();
  ctx?.dispose();
  ctx = null;
});
</script>

<template>
  <div
    ref="canvasRef"
    class="knowledge-sphere"
    role="application"
    aria-label="3D 知识星球，拖拽旋转，点击知识点查看详情"
  >
    <p v-if="webglError" class="knowledge-sphere__fallback" role="status">
      {{ webglError }}
    </p>
  </div>
</template>

<style scoped>
.knowledge-sphere {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: transparent;
  touch-action: none;
}

.knowledge-sphere :deep(canvas) {
  display: block;
  outline: none;
}

.knowledge-sphere__fallback {
  position: absolute;
  inset: 0;
  margin: 0;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  text-align: center;
  font-family: var(--site-sans);
  font-size: var(--fs-sm);
  color: var(--site-text-secondary);
}
</style>
