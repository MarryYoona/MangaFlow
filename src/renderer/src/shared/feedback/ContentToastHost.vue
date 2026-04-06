<template>
  <div class="toast-host">
    <transition-group name="toast" tag="div" class="toast-track">
      <div
        v-for="item in state.items"
        :key="item.id"
        class="toast-item"
        :class="`toast-${item.type}`"
      >
        {{ item.text }}
      </div>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import { useContentToastState } from './contentToast'

const state = useContentToastState()
</script>

<style scoped>
.toast-host {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  z-index: 9999;
  display: flex;
  justify-content: center;
  width: min(560px, calc(100% - 64px));
}

.toast-track {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.toast-item {
  position: relative;
  width: fit-content;
  max-width: 100%;
  padding: 12px 28px;
  border-radius: 100px;
  background: rgba(28, 28, 34, 0.75);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  letter-spacing: 0.4px;
  text-align: center;
  box-shadow: 
    0 4px 24px -6px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(255, 255, 255, 0.08) inset;
  will-change: transform, opacity;
}

.toast-success {
  color: #63e2b7;
  text-shadow: 0 0 12px rgba(99, 226, 183, 0.2);
  box-shadow: 
    0 8px 32px -8px rgba(99, 226, 183, 0.15),
    0 0 0 1px rgba(99, 226, 183, 0.15) inset;
}

.toast-error {
  color: #f08a8a;
  text-shadow: 0 0 12px rgba(240, 138, 138, 0.2);
  box-shadow: 
    0 8px 32px -8px rgba(255, 107, 107, 0.15),
    0 0 0 1px rgba(255, 107, 107, 0.15) inset;
}

.toast-warning {
  color: #f5d587;
  text-shadow: 0 0 12px rgba(245, 213, 135, 0.2);
  box-shadow: 
    0 8px 32px -8px rgba(255, 199, 95, 0.15),
    0 0 0 1px rgba(255, 199, 95, 0.15) inset;
}

.toast-info {
  color: #8bb4f7;
  text-shadow: 0 0 12px rgba(139, 180, 247, 0.2);
  box-shadow: 
    0 8px 32px -8px rgba(130, 170, 255, 0.15),
    0 0 0 1px rgba(130, 170, 255, 0.15) inset;
}

.toast-enter-active,
.toast-leave-active,
.toast-move {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.9);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(-16px) scale(0.95);
}

.toast-leave-active {
  position: absolute;
}
</style>