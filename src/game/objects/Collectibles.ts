import Phaser from 'phaser'
import { TILE_SIZE, TILES_MAP, GRAVITY } from '../config'
import { TileType } from '../types'
import { audioManager } from '../utils/AudioManager'

export class Coin extends Phaser.Physics.Arcade.Sprite {
  collected: boolean = false
  animFrame: number = 0

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'coin')
    
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(false)
    this.setGravityY(GRAVITY * 60)
    this.setVelocityY(-100)
  }

  update(_time: number, _delta: number) {
    this.animFrame++
  }

  collect() {
    if (this.collected) return
    this.collected = true
    
    const scoreEvent = new CustomEvent('addScore', { detail: 100 })
    window.dispatchEvent(scoreEvent)
    const coinEvent = new CustomEvent('addCoin', {})
    window.dispatchEvent(coinEvent)
    audioManager.playCoinSound()
    
    this.destroy()
  }
}

export class Mushroom extends Phaser.Physics.Arcade.Sprite {
  collected: boolean = false
  levelData: TileType[][] = []

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'mushroom')
    
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(false)
    this.setGravityY(GRAVITY * 60)
    this.setVelocityX(80)
  }

  setLevelData(level: TileType[][]) {
    this.levelData = level
  }

  update() {
    this.checkCollisions()
  }

  private checkCollisions() {
    const tileSize = TILE_SIZE
    
    const left = Math.floor(this.x / tileSize)
    const right = Math.floor((this.x + this.width - 1) / tileSize)
    const top = Math.floor(this.y / tileSize)
    const bottom = Math.floor((this.y + this.height - 1) / tileSize)

    for (let x = left; x <= right; x++) {
      if (bottom >= 0 && bottom < this.levelData.length && x >= 0 && x < this.levelData[0].length) {
        const tileValue = this.levelData[bottom][x]
        const tile = TILES_MAP[tileValue]
        
        if (tile && tile.solid) {
          const tileTop = bottom * tileSize
          this.y = tileTop - this.height
          this.setVelocityY(0)
        }
      }
    }

    for (let y = top; y <= bottom; y++) {
      if (y >= 0 && y < this.levelData.length) {
        const leftTileValue = this.levelData[y][left]
        const rightTileValue = this.levelData[y][right]
        
        const leftTile = TILES_MAP[leftTileValue]
        const rightTile = TILES_MAP[rightTileValue]
        
        if (leftTile && leftTile.solid) {
          this.x = (left + 1) * tileSize
          this.setVelocityX(-this.body!.velocity.x)
        }
        if (rightTile && rightTile.solid) {
          this.x = right * tileSize - this.width
          this.setVelocityX(-this.body!.velocity.x)
        }
      }
    }
  }

  collect() {
    if (this.collected) return
    this.collected = true
    
    const scoreEvent = new CustomEvent('addScore', { detail: 1000 })
    window.dispatchEvent(scoreEvent)
    const growEvent = new CustomEvent('playerGrow', {})
    window.dispatchEvent(growEvent)
    audioManager.playPowerUpSound()
    
    this.destroy()
  }
}

export class Flower extends Phaser.Physics.Arcade.Sprite {
  collected: boolean = false
  animFrame: number = 0

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'flower')
    
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(false)
    this.setGravityY(0)
  }

  update(_time: number, _delta: number) {
    this.animFrame++
  }

  collect() {
    if (this.collected) return
    this.collected = true
    
    const scoreEvent = new CustomEvent('addScore', { detail: 1000 })
    window.dispatchEvent(scoreEvent)
    const flowerEvent = new CustomEvent('playerGetFlower', {})
    window.dispatchEvent(flowerEvent)
    audioManager.playPowerUpSound()
    
    this.destroy()
  }
}

export class Fireball extends Phaser.Physics.Arcade.Sprite {
  active: boolean = true
  animFrame: number = 0
  direction: number = 1

  constructor(scene: Phaser.Scene, x: number, y: number, direction: number) {
    super(scene, x, y, 'fireball')
    
    this.direction = direction
    
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(false)
    this.setGravityY(GRAVITY * 30)
    this.setVelocityX(direction * 320)
    this.setVelocityY(-160)
  }

  update(_time: number, _delta: number) {
    this.animFrame++
    
    this.checkTileCollisions()
  }

  private checkTileCollisions() {
    const tileSize = TILE_SIZE
    
    const gridX = Math.floor((this.x + this.width / 2) / tileSize)
    const gridY = Math.floor((this.y + this.height / 2) / tileSize)
    
    const levelData = this.scene.scene.get('GameScene').data.get('levelData') as TileType[][] | undefined
    if (levelData && 
        gridY >= 0 && gridY < levelData.length && 
        gridX >= 0 && gridX < levelData[0]?.length) {
      const tileValue = levelData[gridY][gridX]
      const tile = TILES_MAP[tileValue]
      
      if (tile && tile.solid) {
        this.active = false
        this.destroy()
      }
    }
  }
}
