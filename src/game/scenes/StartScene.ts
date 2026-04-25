import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from '../config'

export class StartScene extends Phaser.Scene {
  private startText!: Phaser.GameObjects.Text
  private blinkTimer: number = 0

  constructor() {
    super({ key: 'StartScene' })
  }

  create() {
    this.cameras.main.setBackgroundColor(0x5C94FC)

    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 100, '超级马里奥', {
      fontSize: '64px',
      fontFamily: 'Arial',
      color: '#FF0000',
      fontStyle: 'bold'
    })
    title.setOrigin(0.5)
    title.setStroke('#FFFFFF', 4)

    const subtitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, 'Phaser 3 版', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#FFFFFF'
    })
    subtitle.setOrigin(0.5)

    this.startText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 50, '按任意键开始游戏', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#FFFFFF'
    })
    this.startText.setOrigin(0.5)

    const instructions = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 120, 
      '← → 移动   空格/↑ 跳跃   Shift 奔跑   X/Z 射击', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#FFFFFF'
    })
    instructions.setOrigin(0.5)

    this.input.keyboard!.on('keydown', () => {
      this.startGame()
    })

    this.input.on('pointerdown', () => {
      this.startGame()
    })
  }

  update(_time: number, delta: number) {
    this.blinkTimer += delta
    if (this.blinkTimer > 500) {
      this.blinkTimer = 0
      this.startText.setVisible(!this.startText.visible)
    }
  }

  private startGame() {
    this.scene.start('GameScene')
  }
}
