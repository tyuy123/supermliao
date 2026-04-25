<template>
  <div class="game-container" ref="gameContainerRef">
    <GameUI />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import Phaser from 'phaser'
import { createGame } from '../game'
import GameUI from './GameUI.vue'

const gameContainerRef = ref<HTMLElement | null>(null)
let gameInstance: Phaser.Game | null = null

onMounted(() => {
  if (gameContainerRef.value) {
    gameInstance = createGame(gameContainerRef.value)
  }
})

onUnmounted(() => {
  if (gameInstance) {
    gameInstance.destroy(true)
    gameInstance = null
  }
})
</script>

<style scoped>
.game-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #000000;
}

.game-container :deep(canvas) {
  display: block;
}
</style>
