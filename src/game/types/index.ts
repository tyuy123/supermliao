export enum GameState {
  START = 'start',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAMEOVER = 'gameover',
  WIN = 'win',
}

export enum TileType {
  EMPTY = 0,
  GROUND = 1,
  BRICK = 2,
  QUESTION = 3,
  PIPE_TOP = 4,
  PIPE_BODY = 5,
  CLOUD = 6,
  BUSH = 7,
}

export interface ITileConfig {
  type: TileType;
  solid: boolean;
  color: number;
}

export interface IGameState {
  score: number;
  coins: number;
  gameTime: number;
  gameState: GameState;
}

export interface IPlayerState {
  big: boolean;
  canShoot: boolean;
  invincible: boolean;
  facingRight: boolean;
}
