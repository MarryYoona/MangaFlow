<template>
  <n-config-provider :theme="darkTheme" :locale="zhCN" :date-locale="dateZhCN">
    <n-message-provider>
      <router-view />
    </n-message-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { darkTheme, zhCN, dateZhCN } from 'naive-ui'
import { useAccountStore } from '../features/account/store/store'

const accountStore = useAccountStore()

onMounted(async () => {
  try {
    await accountStore.init()
  } catch (error) {
    console.error('Account init failed:', error)
  }

  accountStore.bindAuthListener()
})

onUnmounted(() => {
  accountStore.disposeAuthListener()
})
</script>