import Phaser from 'phaser'
import { TILE_SIZE, TILES_MAP, MOVE_SPEED, RUN_SPEED, JUMP_FORCE, GRAVITY } from '../config'
import { TileType } from '../types'
import { audioManager } from '../utils/AudioManager'

export interface IPlayer extends Phaser.Physics.Arcade.Sprite {
  isBig: boolean
  canShoot: boolean
  invincible: boolean
  invincibleTime: number
  shootCooldown: number
  facingRight: boolean
  levelData: TileType[][]
  
  grow(): void
  getFlower(): void
  shoot(): void
  die(): void
  setLevelData(level: TileType[][]): void
  activateQuestionBlock(gridX: number, gridY: number): void
}

export class Player extends Phaser.Physics.Arcade.Sprite implements IPlayer {
  isBig: boolean = false
  canShoot: boolean = false
  invincible: boolean = false
  invincibleTime: number = 0
  shootCooldown: number = 0
  facingRight: boolean = true
  levelData: TileType[][] = []
  
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd: {
    up: Phaser.Input.Keyboard.Key
    down: Phaser.Input.Keyboard.Key
    left: Phaser.Input.Keyboard.Key
    right: Phaser.Input.Keyboard.Key
  }
  private shiftKey: Phaser.Input.Keyboard.Key
  private spaceKey: Phaser.Input.Keyboard.Key
  private xKey: Phaser.Input.Keyboard.Key
  private zKey: Phaser.Input.Keyboard.Key
  
  private isGrowing: boolean = false
  private growAnimationTime: number = 0
  private growAnimationDuration: number = 500
  private originalHeight: number = 0
  private originalY: number = 0

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player')
    
    this.cursors = scene.input.keyboard!.createCursorKeys()
    this.wasd = {
      up: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    }
    this.shiftKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)
    this.spaceKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    this.xKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.X)
    this.zKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z)
    
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(false)
    this.setGravityY(GRAVITY * 60)
  }

  setLevelData(level: TileType[][]) {
    this.levelData = level
  }

  update(time: number, delta: number) {
    if (this.invincible) {
      this.invincibleTime -= delta
      if (this.invincibleTime <= 0) {
        this.invincible = false
        this.setAlpha(1)
      } else {
        this.setAlpha(Math.floor(time / 100) % 2 === 0 ? 1 : 0)
      }
    }

    if (this.isGrowing) {
      this.growAnimationTime += delta
      const progress = Math.min(this.growAnimationTime / this.growAnimationDuration, 1)
      
      const easeProgress = this.easeInOutCubic(progress)
      const scaleY = 1 + easeProgress
      
      this.setScale(1, scaleY)
      
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(body.width, this.displayHeight)
      
      const currentHeight = this.displayHeight
      const heightDelta = currentHeight - this.originalHeight
      this.y = this.originalY - heightDelta
      
      if (progress >= 1) {
        this.isGrowing = false
      }
    }

    if (this.shootCooldown > 0) {
      this.shootCooldown -= delta
    }

    const isRunning = this.shiftKey.isDown
    const speed = isRunning ? RUN_SPEED : MOVE_SPEED

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.setVelocityX(-speed)
      this.facingRight = false
      this.setFlipX(true)
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.setVelocityX(speed)
      this.facingRight = true
      this.setFlipX(false)
    } else {
      this.setVelocityX(0)
    }

    const jumpPressed = this.cursors.up.isDown || this.wasd.up.isDown || this.spaceKey.isDown
    if (jumpPressed && this.body!.touching.down) {
      this.setVelocityY(JUMP_FORCE * 10)
      audioManager.playJumpSound()
    }

    if ((this.xKey.isDown || this.zKey.isDown) && this.shootCooldown <= 0) {
      this.shoot()
      this.shootCooldown = 300
    }

    this.checkCollisions()
  }

  private checkCollisions() {
    this.checkTileCollisions('horizontal')
    this.checkTileCollisions('vertical')
  }

  private checkTileCollisions(direction: 'horizontal' | 'vertical') {
    const body = this.body as Phaser.Physics.Arcade.Body
    const tileSize = TILE_SIZE
    
    const left = Math.floor(this.x / tileSize)
    const right = Math.floor((this.x + this.width - 1) / tileSize)
    const top = Math.floor(this.y / tileSize)
    const bottom = Math.floor((this.y + this.height - 1) / tileSize)

    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        if (y >= 0 && y < this.levelData.length && x >= 0 && x < this.levelData[0].length) {
          const tileValue = this.levelData[y][x]
          const tile = TILES_MAP[tileValue]
          
          if (tile && tile.solid) {
            const tileLeft = x * tileSize
            const tileRight = tileLeft + tileSize
            const tileTop = y * tileSize
            const tileBottom = tileTop + tileSize

            if (direction === 'horizontal') {
              if (body.velocity.x > 0 && this.x + this.width > tileLeft) {
                this.x = tileLeft - this.width
                body.velocity.x = 0
              } else if (body.velocity.x < 0 && this.x < tileRight) {
                this.x = tileRight
                body.velocity.x = 0
              }
            } else {
              if (body.velocity.y > 0 && this.y + this.height > tileTop) {
                this.y = tileTop - this.height
                body.velocity.y = 0
              } else if (body.velocity.y < 0 && this.y < tileBottom) {
                this.y = tileBottom
                body.velocity.y = 0
                this.hitBlock(tileValue, x, y)
              }
            }
          }
        }
      }
    }
  }

  private hitBlock(tileValue: TileType, gridX: number, gridY: number) {
    const tile = TILES_MAP[tileValue]
    if (!tile) return

    if (tile.type === TileType.QUESTION) {
      this.activateQuestionBlock(gridX, gridY)
    } else if (tile.type === TileType.BRICK) {
      const questionGridY = gridY - 1
      if (questionGridY >= 0 && this.levelData[questionGridY][gridX] === TileType.QUESTION) {
        this.activateQuestionBlock(gridX, questionGridY)
      }
      
      if (this.isBig) {
        this.levelData[gridY][gridX] = TileType.EMPTY
        const event = new CustomEvent('addScore', { detail: 50 })
        window.dispatchEvent(event)
        audioManager.playBumpSound()
      } else {
        audioManager.playBumpSound()
      }
    }
  }

  activateQuestionBlock(gridX: number, gridY: number) {
    this.levelData[gridY][gridX] = TileType.EMPTY
    const tileX = gridX * TILE_SIZE
    const tileY = gridY * TILE_SIZE
    
    const rand = Math.random()
    if (rand < 0.6) {
      const event = new CustomEvent('createCoin', { detail: { x: tileX + 4, y: tileY } })
      window.dispatchEvent(event)
      const scoreEvent = new CustomEvent('addScore', { detail: 100 })
      window.dispatchEvent(scoreEvent)
      const coinEvent = new CustomEvent('addCoin', {})
      window.dispatchEvent(coinEvent)
      audioManager.playCoinSound()
    } else if (rand < 0.8) {
      const event = new CustomEvent('createMushroom', { detail: { x: tileX, y: tileY } })
      window.dispatchEvent(event)
      const scoreEvent = new CustomEvent('addScore', { detail: 1000 })
      window.dispatchEvent(scoreEvent)
      audioManager.playPowerUpSound()
    } else {
      if (this.isBig) {
        const event = new CustomEvent('createFlower', { detail: { x: tileX, y: tileY } })
        window.dispatchEvent(event)
        const scoreEvent = new CustomEvent('addScore', { detail: 1000 })
        window.dispatchEvent(scoreEvent)
        audioManager.playPowerUpSound()
      } else {
        const event = new CustomEvent('createMushroom', { detail: { x: tileX, y: tileY } })
        window.dispatchEvent(event)
        const scoreEvent = new CustomEvent('addScore', { detail: 1000 })
        window.dispatchEvent(scoreEvent)
        audioManager.playPowerUpSound()
      }
    }
  }

  grow() {
    if (!this.isBig && !this.isGrowing) {
      this.isBig = true
      this.isGrowing = true
      this.growAnimationTime = 0
      this.originalHeight = this.displayHeight
      this.originalY = this.y
    }
  }

  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }

  getFlower() {
    this.canShoot = true
  }

  shoot() {
    if (this.canShoot) {
      const direction = this.facingRight ? 1 : -1
      const event = new CustomEvent('createFireball', {
        detail: {
          x: this.x + (this.facingRight ? this.width : 0),
          y: this.y + this.height / 2,
          direction
        }
      })
      window.dispatchEvent(event)
    }
  }

  die() {
    if (this.invincible) return
    
    if (this.isBig) {
      this.isBig = false
      this.canShoot = false
      this.invincible = true
      this.invincibleTime = 2000
      
      const currentHeight = this.displayHeight
      this.setScale(1, 1)
      const body = this.body as Phaser.Physics.Arcade.Body
      body.setSize(body.width, this.displayHeight)
      
      const heightDelta = currentHeight - this.displayHeight
      this.y += heightDelta
    } else {
      const event = new CustomEvent('gameOver', {})
      window.dispatchEvent(event)
    }
  }
}
