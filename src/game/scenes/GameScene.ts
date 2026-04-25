import Phaser from 'phaser'
import { Player } from '../objects/Player'
import { Enemy } from '../objects/Enemy'
import { Coin, Mushroom, Flower, Fireball } from '../objects/Collectibles'
import { levelData } from '../config/level'
import { TILE_SIZE, GAME_WIDTH, GAME_HEIGHT } from '../config'
import { TileType, GameState, IGameState } from '../types'
import { audioManager } from '../utils/AudioManager'

export class GameScene extends Phaser.Scene {
  private player!: Player
  private enemies!: Phaser.Physics.Arcade.Group
  private collectibles!: Phaser.Physics.Arcade.Group
  private fireballs!: Phaser.Physics.Arcade.Group
  private levelData: TileType[][] = []
  private gameState: IGameState = {
    score: 0,
    coins: 0,
    gameTime: 400,
    gameState: GameState.PLAYING
  }
  private timeAccumulator: number = 0
  private flagX: number = 2900
  private flagY: number = 192
  private flagMoving: boolean = false
  private flagCurrentY: number = 192

  constructor() {
    super({ key: 'GameScene' })
  }

  init() {
    this.levelData = JSON.parse(JSON.stringify(levelData))
    this.data.set('levelData', this.levelData)
    this.gameState = {
      score: 0,
      coins: 0,
      gameTime: 400,
      gameState: GameState.PLAYING
    }
    this.timeAccumulator = 0
    this.flagMoving = false
    this.flagCurrentY = this.flagY
  }

  preload() {
    this.registerEventListeners()
  }

  create() {
    audioManager.init()
    
    this.createTextures()
    
    this.enemies = this.physics.add.group()
    this.collectibles = this.physics.add.group()
    this.fireballs = this.physics.add.group()
    
    this.player = new Player(this, 64, 400)
    this.player.setLevelData(this.levelData)
    this.add.existing(this.player)
    
    const enemyPositions = [800, 1200, 1600, 2000, 2400, 2800, 3200, 3600, 4000, 4400]
    enemyPositions.forEach(x => {
      const enemy = new Enemy(this, x, 448)
      enemy.setLevelData(this.levelData)
      this.enemies.add(enemy)
      this.add.existing(enemy)
    })
    
    this.cameras.main.setBounds(0, 0, this.levelData[0].length * TILE_SIZE, GAME_HEIGHT)
    this.cameras.main.startFollow(this.player, false, 0.5, 0.5)
    this.cameras.main.setFollowOffset(-GAME_WIDTH / 2 + this.player.width / 2, 0)
    
    this.updateUI()
  }

  private createTextures() {
    const graphics = this.add.graphics()
    
    graphics.fillStyle(0xFF0000)
    graphics.fillRect(0, 0, 28, 32)
    graphics.fillStyle(0x0000FF)
    graphics.fillRect(4, 8, 20, 12)
    graphics.fillStyle(0xFFE0C0)
    graphics.fillRect(4, 0, 20, 8)
    graphics.generateTexture('player', 28, 32)
    graphics.clear()
    
    graphics.fillStyle(0x8B4513)
    graphics.fillEllipse(14, 14, 14, 14)
    graphics.fillStyle(0xF5DEB3)
    graphics.fillRect(4, 16, 20, 12)
    graphics.fillStyle(0x000000)
    graphics.fillRect(6, 8, 6, 8)
    graphics.fillRect(16, 8, 6, 8)
    graphics.generateTexture('enemy', 28, 28)
    graphics.clear()
    
    graphics.fillStyle(0xFFD700)
    graphics.fillEllipse(12, 12, 10, 12)
    graphics.fillStyle(0xFFA500)
    graphics.fillRect(6, 6, 12, 12)
    graphics.generateTexture('coin', 24, 24)
    graphics.clear()
    
    graphics.fillStyle(0xFF0000)
    graphics.arc(14, 14, 14, 0, Math.PI * 2)
    graphics.fill()
    graphics.fillStyle(0xFFFFFF)
    graphics.fillRect(6, 6, 6, 6)
    graphics.fillRect(16, 6, 6, 6)
    graphics.fillRect(11, 16, 6, 6)
    graphics.generateTexture('mushroom', 28, 28)
    graphics.clear()
    
    graphics.fillStyle(0x00FF00)
    graphics.fillRect(10, 16, 8, 12)
    graphics.fillStyle(0xFF0000)
    graphics.arc(14, 10, 10, 0, Math.PI * 2)
    graphics.fill()
    graphics.fillStyle(0xFFFFFF)
    graphics.fillRect(10, 6, 8, 8)
    graphics.generateTexture('flower', 28, 28)
    graphics.clear()
    
    graphics.fillStyle(0xFF0000)
    graphics.arc(6, 6, 6, 0, Math.PI * 2)
    graphics.fill()
    graphics.fillStyle(0xFFFF00)
    graphics.arc(6, 6, 3, 0, Math.PI * 2)
    graphics.fill()
    graphics.generateTexture('fireball', 12, 12)
    graphics.clear()
    
    graphics.destroy()
  }

  private registerEventListeners() {
    window.addEventListener('addScore', ((e: CustomEvent) => {
      this.gameState.score += e.detail
      this.updateUI()
    }) as EventListener)

    window.addEventListener('addCoin', (() => {
      this.gameState.coins++
      this.updateUI()
    }) as EventListener)

    window.addEventListener('gameOver', (() => {
      this.gameState.gameState = GameState.GAMEOVER
      audioManager.playGameOverSound()
      this.scene.start('GameOverScene', { score: this.gameState.score })
    }) as EventListener)

    window.addEventListener('playerGrow', (() => {
      if (this.player) {
        this.player.grow()
      }
    }) as EventListener)

    window.addEventListener('playerGetFlower', (() => {
      if (this.player) {
        this.player.getFlower()
      }
    }) as EventListener)

    window.addEventListener('createCoin', ((e: CustomEvent) => {
      const coin = new Coin(this, e.detail.x, e.detail.y)
      this.collectibles.add(coin)
      this.add.existing(coin)
    }) as EventListener)

    window.addEventListener('createMushroom', ((e: CustomEvent) => {
      const mushroom = new Mushroom(this, e.detail.x, e.detail.y)
      mushroom.setLevelData(this.levelData)
      this.collectibles.add(mushroom)
      this.add.existing(mushroom)
    }) as EventListener)

    window.addEventListener('createFlower', ((e: CustomEvent) => {
      const flower = new Flower(this, e.detail.x, e.detail.y)
      this.collectibles.add(flower)
      this.add.existing(flower)
    }) as EventListener)

    window.addEventListener('createFireball', ((e: CustomEvent) => {
      const fireball = new Fireball(this, e.detail.x, e.detail.y, e.detail.direction)
      this.fireballs.add(fireball)
      this.add.existing(fireball)
    }) as EventListener)
  }

  update(time: number, delta: number) {
    if (this.gameState.gameState !== GameState.PLAYING) return

    this.timeAccumulator += delta
    if (this.timeAccumulator >= 1000) {
      this.gameState.gameTime--
      this.timeAccumulator = 0
      if (this.gameState.gameTime <= 0) {
        this.gameOver()
      }
      this.updateUI()
    }

    if (this.player && this.player.scene) {
      this.player.update(time, delta)
    }

    this.enemies.getChildren().forEach((child) => {
      const enemy = child as Enemy
      if (enemy.scene) {
        enemy.update()
      }
    })

    this.collectibles.getChildren().forEach((child) => {
      const item = child as Coin | Mushroom | Flower
      if (item.scene) {
        if (item instanceof Mushroom) {
          item.update()
        } else {
          item.update(time, delta)
        }
      }
    })

    this.fireballs.getChildren().forEach((child) => {
      const fireball = child as Fireball
      if (fireball.scene) {
        fireball.update(time, delta)
      }
    })

    this.checkCollisions()

    if (this.flagMoving) {
      if (this.flagCurrentY < this.flagY + 200) {
        this.flagCurrentY += 5
      }
    }

    this.checkFlagCollision()
  }

  private checkCollisions() {
    this.physics.overlap(this.player, this.collectibles, (_, item) => {
      const collectible = item as Coin | Mushroom | Flower
      collectible.collect()
    })

    this.physics.overlap(this.fireballs, this.enemies, (fireball, enemy) => {
      const fb = fireball as Fireball
      const e = enemy as Enemy
      e.die()
      fb.destroy()
    })

    this.physics.overlap(this.player, this.enemies, (_, enemy) => {
      const e = enemy as Enemy
      if (e.isDead) return
      
      if (this.player.body!.velocity.y > 0 && 
          this.player.y + this.player.height - 10 < e.y + e.height / 2) {
        e.die()
        this.player.setVelocityY(-320)
      } else {
        this.player.die()
      }
    })
  }

  private checkFlagCollision() {
    if (this.player.x + this.player.width > this.flagX &&
        this.player.x < this.flagX + 40 &&
        this.player.y + this.player.height > this.flagY) {
      
      if (!this.flagMoving) {
        this.flagMoving = true
        const scoreEvent = new CustomEvent('addScore', { detail: 1000 })
        window.dispatchEvent(scoreEvent)
        audioManager.playWinSound()
        setTimeout(() => {
          this.winGame()
        }, 3000)
      }
    }
  }

  private updateUI() {
    const event = new CustomEvent('updateGameUI', {
      detail: {
        score: this.gameState.score,
        coins: this.gameState.coins,
        gameTime: this.gameState.gameTime
      }
    })
    window.dispatchEvent(event)
  }

  private gameOver() {
    this.gameState.gameState = GameState.GAMEOVER
    audioManager.playGameOverSound()
    this.scene.start('GameOverScene', { score: this.gameState.score })
  }

  private winGame() {
    this.gameState.gameState = GameState.WIN
    this.scene.start('WinScene', { score: this.gameState.score })
  }
}
