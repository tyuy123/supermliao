<template>
  <div class="app">
    <GameView />
  </div>
</template>

<script setup lang="ts">
import GameView from './components/GameView.vue'
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.app {
  width: 100%;
  height: 100%;
  background-color: #000000;
}
</style>
