import Phaser from 'phaser'
import { StartScene } from './scenes/StartScene'
import { GameScene } from './scenes/GameScene'
import { GameOverScene } from './scenes/GameOverScene'
import { WinScene } from './scenes/WinScene'
import { GAME_WIDTH, GAME_HEIGHT } from './config'

export const createGame = (parent: HTMLElement): Phaser.Game => {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent,
    backgroundColor: '#5C94FC',
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false
      }
    },
    scene: [StartScene, GameScene, GameOverScene, WinScene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    pixelArt: true,
    roundPixels: true
  }

  return new Phaser.Game(config)
}

export { GAME_WIDTH, GAME_HEIGHT }
