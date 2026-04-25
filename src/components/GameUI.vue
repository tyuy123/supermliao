<template>
  <div class="game-ui">
    <div class="ui-top">
      <div class="ui-item">
        <span class="ui-label">分数</span>
        <span class="ui-value">{{ score }}</span>
      </div>
      <div class="ui-item">
        <span class="ui-label">金币</span>
        <span class="ui-value">{{ coins }}</span>
      </div>
      <div class="ui-item">
        <span class="ui-label">时间</span>
        <span class="ui-value">{{ gameTime }}</span>
      </div>
    </div>
    <div class="ui-bottom">
      <span class="ui-hint">← → 移动</span>
      <span class="ui-hint">空格/↑ 跳跃</span>
      <span class="ui-hint">Shift 奔跑</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const score = ref(0)
const coins = ref(0)
const gameTime = ref(400)

const handleUpdateUI = (e: CustomEvent) => {
  const data = e.detail
  score.value = data.score
  coins.value = data.coins
  gameTime.value = data.gameTime
}

onMounted(() => {
  window.addEventListener('updateGameUI', handleUpdateUI as EventListener)
})

onUnmounted(() => {
  window.removeEventListener('updateGameUI', handleUpdateUI as EventListener)
})
</script>

<style scoped>
.game-ui {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 10px 20px;
  z-index: 10;
}

.ui-top {
  display: flex;
  justify-content: space-between;
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
}

.ui-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #FFFFFF;
  font-family: Arial, sans-serif;
  text-shadow: 2px 2px 0 #000000;
}

.ui-label {
  font-size: 14px;
  font-weight: bold;
}

.ui-value {
  font-size: 24px;
  font-weight: bold;
}

.ui-bottom {
  display: flex;
  justify-content: center;
  gap: 40px;
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
}

.ui-hint {
  font-size: 14px;
  color: #FFFFFF;
  font-family: Arial, sans-serif;
  text-shadow: 1px 1px 0 #000000;
}
</style>
