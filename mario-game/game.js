const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const coinsElement = document.getElementById('coins');
const timeElement = document.getElementById('time');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const winScreen = document.getElementById('winScreen');
const finalScoreElement = document.getElementById('finalScore');
const winScoreElement = document.getElementById('winScore');

const TILE_SIZE = 32;
const GRAVITY = 0.5;
const JUMP_FORCE = -12;
const MOVE_SPEED = 4;
const RUN_SPEED = 6;
const ENEMY_SPEED = 1.5;

const GameState = {
    START: 'start',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAMEOVER: 'gameover',
    WIN: 'win'
};

let gameState = GameState.START;
let score = 0;
let coins = 0;
let gameTime = 400;
let lastTime = 0;
let timeAccumulator = 0;
let camera = { x: 0, y: 0 };

const keys = {};

let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playSound(frequency, duration, type = 'square', volume = 0.3) {
    if (!audioCtx) return;
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + duration);
}

function playJumpSound() {
    playSound(600, 0.1, 'square', 0.2);
    setTimeout(() => playSound(800, 0.1, 'square', 0.2), 50);
}

function playCoinSound() {
    playSound(988, 0.1, 'square', 0.2);
    setTimeout(() => playSound(1318, 0.15, 'square', 0.2), 50);
}

function playStompSound() {
    playSound(200, 0.1, 'square', 0.3);
    setTimeout(() => playSound(100, 0.15, 'square', 0.3), 50);
}

function playPowerUpSound() {
    playSound(400, 0.1, 'square', 0.2);
    setTimeout(() => playSound(500, 0.1, 'square', 0.2), 50);
    setTimeout(() => playSound(600, 0.1, 'square', 0.2), 100);
    setTimeout(() => playSound(800, 0.15, 'square', 0.2), 150);
}

function playGameOverSound() {
    playSound(400, 0.2, 'square', 0.3);
    setTimeout(() => playSound(300, 0.2, 'square', 0.3), 200);
    setTimeout(() => playSound(200, 0.3, 'square', 0.3), 400);
}

function playWinSound() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
        setTimeout(() => playSound(freq, 0.2, 'square', 0.2), i * 150);
    });
}

function playBumpSound() {
    playSound(150, 0.1, 'square', 0.2);
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 32;
        this.velX = 0;
        this.velY = 0;
        this.onGround = false;
        this.facingRight = true;
        this.big = false;
        this.invincible = false;
        this.invincibleTime = 0;
    }

    update() {
        const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? RUN_SPEED : MOVE_SPEED;
        
        if (keys['ArrowLeft'] || keys['KeyA']) {
            this.velX = -speed;
            this.facingRight = false;
        } else if (keys['ArrowRight'] || keys['KeyD']) {
            this.velX = speed;
            this.facingRight = true;
        } else {
            this.velX = 0;
        }

        if ((keys['ArrowUp'] || keys['KeyW'] || keys['Space']) && this.onGround) {
            this.velY = JUMP_FORCE;
            this.onGround = false;
            playJumpSound();
        }

        this.velY += GRAVITY;
        
        if (this.velY > 15) {
            this.velY = 15;
        }

        this.x += this.velX;
        this.handleHorizontalCollision();
        
        this.y += this.velY;
        this.handleVerticalCollision();

        if (this.x < 0) this.x = 0;
        
        if (this.y > canvas.height + 100) {
            this.die();
        }

        if (this.invincible) {
            this.invincibleTime -= 16;
            if (this.invincibleTime <= 0) {
                this.invincible = false;
            }
        }

        this.updateCamera();
    }

    handleHorizontalCollision() {
        const tiles = this.getCollidingTiles();
        for (const tile of tiles) {
            if (!tile || !tile.solid) continue;
            
            if (this.velX > 0) {
                this.x = tile.x - this.width;
                this.velX = 0;
            } else if (this.velX < 0) {
                this.x = tile.x + TILE_SIZE;
                this.velX = 0;
            }
        }
    }

    handleVerticalCollision() {
        const tiles = this.getCollidingTiles();
        this.onGround = false;
        
        for (const tile of tiles) {
            if (!tile || !tile.solid) continue;
            
            if (this.velY > 0) {
                this.y = tile.y - this.height;
                this.velY = 0;
                this.onGround = true;
            } else if (this.velY < 0) {
                this.y = tile.y + TILE_SIZE;
                this.velY = 0;
                this.hitBlock(tile);
            }
        }
    }

    getCollidingTiles() {
        const tiles = [];
        const left = Math.floor(this.x / TILE_SIZE);
        const right = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const top = Math.floor(this.y / TILE_SIZE);
        const bottom = Math.floor((this.y + this.height - 1) / TILE_SIZE);
        
        for (let y = top; y <= bottom; y++) {
            for (let x = left; x <= right; x++) {
                if (y >= 0 && y < level.length && x >= 0 && x < level[0].length) {
                    tiles.push(tilesMap[level[y][x]] ? 
                        { ...tilesMap[level[y][x]], x: x * TILE_SIZE, y: y * TILE_SIZE, gridX: x, gridY: y } : null);
                }
            }
        }
        return tiles;
    }

    hitBlock(tile) {
        if (tile.type === 'question') {
            level[tile.gridY][tile.gridX] = 0;
            createCoin(tile.x, tile.y);
            addScore(100);
            addCoin();
            playCoinSound();
        } else if (tile.type === 'brick') {
            playBumpSound();
        }
    }

    die() {
        if (this.invincible) return;
        
        if (this.big) {
            this.big = false;
            this.invincible = true;
            this.invincibleTime = 2000;
            this.height = 32;
        } else {
            gameOver();
        }
    }

    updateCamera() {
        const targetX = this.x - canvas.width / 2 + this.width / 2;
        camera.x = Math.max(0, Math.min(targetX, level[0].length * TILE_SIZE - canvas.width));
    }

    draw() {
        if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) return;
        
        const x = this.x - camera.x;
        const y = this.y;
        
        ctx.save();
        if (!this.facingRight) {
            ctx.translate(x + this.width, y);
            ctx.scale(-1, 1);
        } else {
            ctx.translate(x, y);
        }
        
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(4, 0, 20, 8);
        ctx.fillRect(0, 8, 28, 4);
        
        ctx.fillStyle = '#FFE0C0';
        ctx.fillRect(4, 12, 20, 8);
        ctx.fillRect(4, 20, 4, 8);
        ctx.fillRect(20, 20, 4, 8);
        
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(8, 20, 12, 8);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(16, 14, 4, 4);
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(16, 20, 8, 4);
        
        ctx.restore();
    }
}

class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 28;
        this.velX = -ENEMY_SPEED;
        this.velY = 0;
        this.dead = false;
        this.type = 'goomba';
    }

    update() {
        if (this.dead) return;
        
        this.velY += GRAVITY;
        if (this.velY > 15) this.velY = 15;
        
        this.x += this.velX;
        this.y += this.velY;
        
        this.handleCollisions();
    }

    handleCollisions() {
        const bottom = Math.floor((this.y + this.height) / TILE_SIZE);
        const left = Math.floor(this.x / TILE_SIZE);
        const right = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const top = Math.floor(this.y / TILE_SIZE);
        
        for (let x = left; x <= right; x++) {
            if (bottom >= 0 && bottom < level.length && x >= 0 && x < level[0].length) {
                const tile = tilesMap[level[bottom][x]];
                if (tile && tile.solid) {
                    this.y = bottom * TILE_SIZE - this.height;
                    this.velY = 0;
                }
            }
        }
        
        for (let y = top; y <= bottom; y++) {
            if (y >= 0 && y < level.length) {
                const leftTile = tilesMap[level[y][left]];
                const rightTile = tilesMap[level[y][right]];
                
                if (leftTile && leftTile.solid) {
                    this.x = (left + 1) * TILE_SIZE;
                    this.velX = -this.velX;
                }
                if (rightTile && rightTile.solid) {
                    this.x = right * TILE_SIZE - this.width;
                    this.velX = -this.velX;
                }
            }
        }
        
        if (this.x < 0 || this.x > level[0].length * TILE_SIZE - this.width) {
            this.velX = -this.velX;
        }
    }

    die() {
        this.dead = true;
        addScore(200);
        playStompSound();
    }

    draw() {
        if (this.dead) return;
        
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(x + 14, y + 14, 14, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#F5DEB3';
        ctx.fillRect(x + 4, y + 16, 20, 12);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 6, y + 8, 6, 8);
        ctx.fillRect(x + 16, y + 8, 6, 8);
        
        ctx.fillStyle = '#FFF';
        ctx.fillRect(x + 8, y + 10, 2, 2);
        ctx.fillRect(x + 18, y + 10, 2, 2);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(x + 4, y + 24, 8, 4);
        ctx.fillRect(x + 16, y + 24, 8, 4);
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 16;
        this.height = 20;
        this.velY = -8;
        this.originalY = y;
        this.active = true;
    }

    update() {
        if (!this.active) return;
        
        this.velY += GRAVITY;
        this.y += this.velY;
        
        if (this.y >= this.originalY) {
            this.active = false;
        }
    }

    draw() {
        if (!this.active) return;
        
        const x = this.x - camera.x + 8;
        const y = this.y + 6;
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.ellipse(x, y, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.ellipse(x, y, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Mushroom {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 28;
        this.height = 28;
        this.velX = MOVE_SPEED;
        this.velY = 0;
        this.active = true;
    }

    update() {
        if (!this.active) return;
        
        this.velY += GRAVITY;
        if (this.velY > 15) this.velY = 15;
        
        this.x += this.velX;
        this.y += this.velY;
        
        this.handleCollisions();
    }

    handleCollisions() {
        const bottom = Math.floor((this.y + this.height) / TILE_SIZE);
        const left = Math.floor(this.x / TILE_SIZE);
        const right = Math.floor((this.x + this.width - 1) / TILE_SIZE);
        const top = Math.floor(this.y / TILE_SIZE);
        
        for (let x = left; x <= right; x++) {
            if (bottom >= 0 && bottom < level.length && x >= 0 && x < level[0].length) {
                const tile = tilesMap[level[bottom][x]];
                if (tile && tile.solid) {
                    this.y = bottom * TILE_SIZE - this.height;
                    this.velY = 0;
                }
            }
        }
        
        for (let y = top; y <= bottom; y++) {
            if (y >= 0 && y < level.length) {
                const leftTile = tilesMap[level[y][left]];
                const rightTile = tilesMap[level[y][right]];
                
                if (leftTile && leftTile.solid) {
                    this.x = (left + 1) * TILE_SIZE;
                    this.velX = -this.velX;
                }
                if (rightTile && rightTile.solid) {
                    this.x = right * TILE_SIZE - this.width;
                    this.velX = -this.velX;
                }
            }
        }
    }

    draw() {
        if (!this.active) return;
        
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.ellipse(x + 14, y + 8, 14, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(x + 8, y + 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 20, y + 8, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFE0C0';
        ctx.fillRect(x + 8, y + 12, 12, 16);
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x + 10, y + 16, 8, 4);
        ctx.fillRect(x + 10, y + 22, 8, 4);
    }
}

class Flag {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 8;
        this.height = 320;
        this.flagY = y;
        this.flagMoving = false;
    }

    update() {
        if (this.flagMoving && this.flagY < this.y + 200) {
            this.flagY += 5;
        }
    }

    draw() {
        const x = this.x - camera.x;
        const y = this.y;
        
        if (x < -this.width || x > canvas.width) return;
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(x + 2, y, 4, this.height);
        
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.moveTo(x + 6, this.flagY);
        ctx.lineTo(x + 36, this.flagY + 16);
        ctx.lineTo(x + 6, this.flagY + 32);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(x + 4, y, 8, 0, Math.PI * 2);
        ctx.fill();
    }
}

const tilesMap = {
    0: null,
    1: { type: 'ground', solid: true, color: '#8B4513' },
    2: { type: 'brick', solid: true, color: '#FFB852' },
    3: { type: 'question', solid: true, color: '#FFD800' },
    4: { type: 'pipe-top', solid: true, color: '#00AA00' },
    5: { type: 'pipe-body', solid: true, color: '#00AA00' },
    6: { type: 'cloud', solid: false, color: '#FFFFFF' },
    7: { type: 'bush', solid: false, color: '#00AA00' }
};

const level = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,6,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,6,6,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,0,0,0,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,0,0,0,6,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
];

let player;
let enemies = [];
let collectibles = [];
let flag;

function initGame() {
    player = new Player(64, 400);
    
    enemies = [];
    enemies.push(new Enemy(400, 448));
    enemies.push(new Enemy(700, 448));
    enemies.push(new Enemy(1000, 448));
    enemies.push(new Enemy(1300, 448));
    enemies.push(new Enemy(1600, 448));
    enemies.push(new Enemy(2000, 448));
    enemies.push(new Enemy(2300, 448));
    
    collectibles = [];
    
    flag = new Flag(2900, 192);
    
    score = 0;
    coins = 0;
    gameTime = 400;
    camera = { x: 0, y: 0 };
    timeAccumulator = 0;
    
    updateUI();
}

function createCoin(x, y) {
    collectibles.push(new Coin(x, y));
}

function addScore(points) {
    score += points;
    updateUI();
}

function addCoin() {
    coins++;
    updateUI();
}

function updateUI() {
    scoreElement.textContent = score;
    coinsElement.textContent = coins;
    timeElement.textContent = gameTime;
}

function checkCollisions() {
    for (const enemy of enemies) {
        if (enemy.dead) continue;
        
        if (player.x < enemy.x + enemy.width &&
            player.x + player.width > enemy.x &&
            player.y < enemy.y + enemy.height &&
            player.y + player.height > enemy.y) {
            
            if (player.velY > 0 && player.y + player.height - player.velY < enemy.y + enemy.height / 2) {
                enemy.die();
                player.velY = JUMP_FORCE / 2;
            } else {
                player.die();
            }
        }
    }
    
    for (const item of collectibles) {
        if (!item.active) continue;
        
        if (item instanceof Mushroom) {
            if (player.x < item.x + item.width &&
                player.x + player.width > item.x &&
                player.y < item.y + item.height &&
                player.y + player.height > item.y) {
                
                item.active = false;
                player.big = true;
                player.height = 48;
                addScore(1000);
            }
        }
    }
    
    if (player.x < flag.x + flag.width &&
        player.x + player.width > flag.x &&
        !flag.flagMoving) {
        
        flag.flagMoving = true;
        setTimeout(() => {
            winGame();
        }, 2000);
    }
}

function drawBackground() {
    ctx.fillStyle = '#5C94FC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    for (let y = 0; y < level.length; y++) {
        for (let x = 0; x < level[y].length; x++) {
            const tileType = level[y][x];
            const tile = tilesMap[tileType];
            
            if (!tile) continue;
            
            const drawX = x * TILE_SIZE - camera.x;
            const drawY = y * TILE_SIZE;
            
            if (drawX < -TILE_SIZE || drawX > canvas.width) continue;
            
            if (tile.type === 'ground') {
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#9B5523';
                ctx.fillRect(drawX + 2, drawY + 2, TILE_SIZE - 4, 4);
            } else if (tile.type === 'brick') {
                ctx.fillStyle = '#FFB852';
                ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                ctx.strokeStyle = '#000';
                ctx.lineWidth = 2;
                ctx.strokeRect(drawX + 1, drawY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                ctx.beginPath();
                ctx.moveTo(drawX + TILE_SIZE / 2, drawY);
                ctx.lineTo(drawX + TILE_SIZE / 2, drawY + TILE_SIZE);
                ctx.moveTo(drawX, drawY + TILE_SIZE / 2);
                ctx.lineTo(drawX + TILE_SIZE, drawY + TILE_SIZE / 2);
                ctx.stroke();
            } else if (tile.type === 'question') {
                ctx.fillStyle = '#FFD800';
                ctx.fillRect(drawX, drawY, TILE_SIZE, TILE_SIZE);
                ctx.strokeStyle = '#8B4513';
                ctx.lineWidth = 2;
                ctx.strokeRect(drawX + 1, drawY + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                ctx.fillStyle = '#8B4513';
                ctx.font = 'bold 20px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('?', drawX + TILE_SIZE / 2, drawY + TILE_SIZE / 2);
            } else if (tile.type === 'pipe-top') {
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(drawX - 4, drawY, TILE_SIZE + 8, TILE_SIZE);
                ctx.fillStyle = '#00CC00';
                ctx.fillRect(drawX - 2, drawY + 2, 8, TILE_SIZE - 4);
                ctx.fillRect(drawX + TILE_SIZE - 6, drawY + 2, 8, TILE_SIZE - 4);
            } else if (tile.type === 'pipe-body') {
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(drawX - 4, drawY, TILE_SIZE + 8, TILE_SIZE);
                ctx.fillStyle = '#00CC00';
                ctx.fillRect(drawX - 2, drawY, 8, TILE_SIZE);
                ctx.fillRect(drawX + TILE_SIZE - 6, drawY, 8, TILE_SIZE);
            } else if (tile.type === 'cloud') {
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(drawX + 8, drawY + 20, 12, 0, Math.PI * 2);
                ctx.arc(drawX + 20, drawY + 16, 16, 0, Math.PI * 2);
                ctx.arc(drawX + 32, drawY + 20, 12, 0, Math.PI * 2);
                ctx.fill();
            } else if (tile.type === 'bush') {
                ctx.fillStyle = '#00AA00';
                ctx.beginPath();
                ctx.arc(drawX + 8, drawY + 24, 12, 0, Math.PI * 2);
                ctx.arc(drawX + 20, drawY + 20, 16, 0, Math.PI * 2);
                ctx.arc(drawX + 32, drawY + 24, 12, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
}

function update(deltaTime) {
    if (gameState !== GameState.PLAYING) return;
    
    timeAccumulator += deltaTime;
    if (timeAccumulator >= 1000) {
        gameTime--;
        timeAccumulator -= 1000;
        updateUI();
        
        if (gameTime <= 0) {
            gameOver();
        }
    }
    
    player.update();
    
    for (const enemy of enemies) {
        enemy.update();
    }
    
    for (const item of collectibles) {
        item.update();
    }
    
    flag.update();
    
    checkCollisions();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawBackground();
    
    if (gameState !== GameState.PLAYING) return;
    
    for (const item of collectibles) {
        item.draw();
    }
    
    if (flag) flag.draw();
    
    for (const enemy of enemies) {
        enemy.draw();
    }
    
    if (player) player.draw();
}

function gameLoop(timestamp) {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    update(deltaTime);
    draw();
    
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState = GameState.GAMEOVER;
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
    playGameOverSound();
}

function winGame() {
    gameState = GameState.WIN;
    winScoreElement.textContent = score;
    winScreen.classList.remove('hidden');
    playWinSound();
}

function startGame() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    winScreen.classList.add('hidden');
    initAudio();
    initGame();
    gameState = GameState.PLAYING;
}

document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    
    if (gameState === GameState.START || 
        gameState === GameState.GAMEOVER || 
        gameState === GameState.WIN) {
        startGame();
    }
    
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

requestAnimationFrame(gameLoop);