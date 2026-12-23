<script setup>
import { ref, watchPostEffect } from 'vue'
import { useData } from 'vitepress'

defineProps({ size: { type: Number, required: true } })
const { isDark } = useData()
const label = ref('切换深浅模式')

// 预渲染时不知道读者的外观偏好。初次渲染保留相同结构，挂载后再更新按钮说明。
watchPostEffect(() => {
  label.value = isDark.value ? '切换到浅色模式' : '切换到深色模式'
})
</script>

<template>
  <button type="button" :title="label" :aria-label="label" @click="isDark = !isDark">
    <svg viewBox="0 0 24 24" :width="size" :height="size" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
      <path class="moon" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" stroke-linejoin="round" />
      <g class="sun" stroke-linecap="round">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 3v2.2 M12 18.8V21 M3 12h2.2 M18.8 12H21 M5.6 5.6l1.6 1.6 M16.8 16.8l1.6 1.6 M5.6 18.4l1.6-1.6 M16.8 7.2l1.6-1.6" />
      </g>
    </svg>
  </button>
</template>

<style scoped>
.sun, .dark .moon { display: none; }
.dark .sun { display: inline; }
</style>
