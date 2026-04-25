import { TileType, ITileConfig } from '../types'

export const TILE_SIZE = 32
export const GRAVITY = 0.5
export const JUMP_FORCE = -12
export const MOVE_SPEED = 160
export const RUN_SPEED = 240
export const ENEMY_SPEED = 60

export const GAME_WIDTH = 800
export const GAME_HEIGHT = 600

export const TILES_MAP: Record<TileType, ITileConfig | null> = {
  [TileType.EMPTY]: null,
  [TileType.GROUND]: { type: TileType.GROUND, solid: true, color: 0x8B4513 },
  [TileType.BRICK]: { type: TileType.BRICK, solid: true, color: 0xFFB852 },
  [TileType.QUESTION]: { type: TileType.QUESTION, solid: true, color: 0xFFD800 },
  [TileType.PIPE_TOP]: { type: TileType.PIPE_TOP, solid: true, color: 0x00AA00 },
  [TileType.PIPE_BODY]: { type: TileType.PIPE_BODY, solid: true, color: 0x00AA00 },
  [TileType.CLOUD]: { type: TileType.CLOUD, solid: false, color: 0xFFFFFF },
  [TileType.BUSH]: { type: TileType.BUSH, solid: false, color: 0x00AA00 },
}
