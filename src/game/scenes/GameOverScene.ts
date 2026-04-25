import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from '../config'

export class GameOverScene extends Phaser.Scene {
  private finalScore: number = 0

  constructor() {
    super({ key: 'GameOverScene' })
  }

  init(data: { score: number }) {
    this.finalScore = data.score || 0
  }

  create() {
    this.cameras.main.setBackgroundColor(0x000000)

    const gameOverText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 100, '游戏结束', {
      fontSize: '64px',
      fontFamily: 'Arial',
      color: '#FF0000',
      fontStyle: 'bold'
    })
    gameOverText.setOrigin(0.5)

    const scoreText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, `最终得分: ${this.finalScore}`, {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#FFFFFF'
    })
    scoreText.setOrigin(0.5)

    const restartText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 60, '按任意键重新开始', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#FFFF00'
    })
    restartText.setOrigin(0.5)

    this.input.keyboard!.on('keydown', () => {
      this.restartGame()
    })

    this.input.on('pointerdown', () => {
      this.restartGame()
    })
  }

  private restartGame() {
    this.scene.start('StartScene')
  }
}
