import Phaser from 'phaser'
import { TILE_SIZE, TILES_MAP, ENEMY_SPEED, GRAVITY } from '../config'
import { TileType } from '../types'
import { audioManager } from '../utils/AudioManager'

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  isDead: boolean = false
  levelData: TileType[][] = []

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'enemy')
    
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(false)
    this.setVelocityX(-ENEMY_SPEED)
    this.setGravityY(GRAVITY * 60)
  }

  setLevelData(level: TileType[][]) {
    this.levelData = level
  }

  update() {
    if (this.isDead) return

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

    const levelWidth = this.levelData[0].length * tileSize
    if (this.x < 0 || this.x > levelWidth - this.width) {
      this.setVelocityX(-this.body!.velocity.x)
    }
  }

  die() {
    this.isDead = true
    const event = new CustomEvent('addScore', { detail: 200 })
    window.dispatchEvent(event)
    audioManager.playStompSound()
    this.destroy()
  }
}
